#!/usr/bin/env bash
set -euo pipefail

BACKEND_URL="${1:-${STAGING_BACKEND_URL:-}}"
WEB_URL="${2:-${STAGING_WEB_URL:-}}"

if [[ -z "${BACKEND_URL}" || -z "${WEB_URL}" ]]; then
  echo "Uso: $0 <STAGING_BACKEND_URL> <STAGING_WEB_URL>"
  echo "   o define STAGING_BACKEND_URL y STAGING_WEB_URL en el entorno."
  exit 1
fi

BACKEND_URL="${BACKEND_URL%/}"
WEB_URL="${WEB_URL%/}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "=== Paso A: Verificación base de staging (health, OpenAPI, CORS, SPA) ==="
"${SCRIPT_DIR}/verify-staging.sh" "${BACKEND_URL}" "${WEB_URL}"

echo ""
echo "=== Paso B: Verificación de rutas SPA de Etapa 2 en Vercel ==="
for route in "/" "/welcome" "/login" "/register" "/calendar" "/profile"; do
  curl -fsS --max-time 15 -o /dev/null "${WEB_URL}${route}"
  echo "    OK: ${WEB_URL}${route} -> 200"
done

echo ""
echo "=== Paso C: Smoke E2E de Etapa 2 (X-Request-Id -> Hoy CA-09 -> Calendario CA-05 -> ICS CA-13 -> Limpieza) ==="
python3 - "${BACKEND_URL}" <<'PY'
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone

origin = sys.argv[1].rstrip("/")
base = origin + "/api/v1"


def req(method, path, payload=None, token=None, accept="application/json", request_id=None, full_url=False):
    url = (origin + path) if full_url else (base + path)
    headers = {"Accept": accept}
    data = None
    if payload is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(payload).encode("utf-8")
    if token:
        headers["Authorization"] = f"Bearer {token}"
    if request_id:
        headers["X-Request-Id"] = request_id
    request = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(request, timeout=20) as resp:
            raw = resp.read().decode("utf-8")
            content_type = resp.headers.get("Content-Type", "")
            body = json.loads(raw) if raw and "json" in content_type else raw
            return resp.status, body, resp.headers
    except urllib.error.HTTPError as err:
        raw = err.read().decode("utf-8", errors="replace")
        content_type = err.headers.get("Content-Type", "") if err.headers else ""
        try:
            body = json.loads(raw) if raw and "json" in content_type else raw
        except Exception:
            body = raw
        return err.code, body, err.headers


smoke_req_id = f"smoke-e2-{int(time.time())}"
email = f"smoke.etapa2.{int(time.time())}@semestr-qa.example.com"
password = "SmokePassword123!"

# 1. Registro + Login con correlación X-Request-Id
status, reg, headers = req("POST", "/auth/register", {
    "name": "Estudiante Smoke Etapa 2",
    "email": email,
    "password": password,
    "termsAccepted": True,
    "minimumAgeConfirmed": True,
}, request_id=smoke_req_id)
assert status == 201, f"Registro falló ({status}): {reg}"
assert headers.get("X-Request-Id") == smoke_req_id, f"X-Request-Id no preservado: {headers.get('X-Request-Id')}"
print(f"    OK 1/8: Registro con correlación X-Request-Id ({smoke_req_id})")

status, login, _ = req("POST", "/auth/login", {"email": email, "password": password})
assert status == 200 and login.get("accessToken"), f"Login falló ({status}): {login}"
token = login["accessToken"]
refresh_token = login["refreshToken"]

created_activities = []
created_courses = []

try:
    # 2. Crear curso y 3 actividades (atrasada, hoy todo el día, futura con rango)
    status, course, _ = req("POST", "/courses", {
        "name": "Arquitectura de Software",
        "code": "INF-401",
        "color": "#7C3AED",
    }, token)
    assert status == 201, f"Crear curso falló ({status}): {course}"
    created_courses.append(course["id"])

    now = datetime.now(timezone.utc).replace(microsecond=0)
    past_due = (now - timedelta(days=1)).isoformat().replace("+00:00", "Z")
    today_all_day = now.replace(hour=17, minute=0, second=0).isoformat().replace("+00:00", "Z")
    upcoming_start = (now + timedelta(days=3)).isoformat().replace("+00:00", "Z")
    upcoming_end = (now + timedelta(days=3, hours=2)).isoformat().replace("+00:00", "Z")

    status, a_overdue, _ = req("POST", "/activities", {
        "title": "Smoke E2 Atrasada",
        "courseId": course["id"],
        "dueDate": past_due,
        "priority": "ALTA",
    }, token)
    assert status == 201, f"Crear atrasada falló ({status}): {a_overdue}"
    created_activities.append(a_overdue["id"])

    status, a_today, _ = req("POST", "/activities", {
        "title": "Smoke E2 Hoy Todo el Día",
        "courseId": course["id"],
        "dueDate": today_all_day,
        "allDay": True,
    }, token)
    assert status == 201, f"Crear hoy todo el día falló ({status}): {a_today}"
    created_activities.append(a_today["id"])

    status, a_upcoming, _ = req("POST", "/activities", {
        "title": "Smoke E2 Examen Rango",
        "courseId": course["id"],
        "type": "EXAMEN",
        "dueDate": upcoming_start,
        "endDate": upcoming_end,
    }, token)
    assert status == 201, f"Crear futura rango falló ({status}): {a_upcoming}"
    created_activities.append(a_upcoming["id"])
    print("    OK 2/8: Curso y 3 actividades creadas")

    # 3. Verificar GET /activities/today (CA-09)
    status, today_view, _ = req("GET", "/activities/today?include_archived_courses=false", token=token)
    assert status == 200, f"GET /activities/today falló ({status}): {today_view}"
    summary = today_view["summary"]
    assert summary["overdueCount"] == 1, f"overdueCount esperado=1: {summary}"
    assert summary["pendingCount"] == 3, f"pendingCount esperado=3: {summary}"
    print(f"    OK 3/8: Vista Hoy (CA-09) validada: {summary}")

    # 4. Verificar rango calendario GET /activities?from=&to= (CA-05)
    from_param = urllib.parse.quote((now - timedelta(days=7)).isoformat().replace("+00:00", "Z"))
    to_param = urllib.parse.quote((now + timedelta(days=7)).isoformat().replace("+00:00", "Z"))
    status, cal_page, _ = req("GET", f"/activities?from={from_param}&to={to_param}&size=50", token=token)
    assert status == 200 and cal_page["totalElements"] == 3, f"Rango calendario falló ({status}): {cal_page}"
    print("    OK 4/8: Rango de calendario (CA-05) validado")

    # 5. Completar 1 actividad y validar contador semanal
    status, completed, _ = req("POST", f"/activities/{a_overdue['id']}/complete", token=token)
    assert status == 200 and completed["status"] == "COMPLETADA", f"Completar falló ({status}): {completed}"
    status, today_after, _ = req("GET", "/activities/today?include_archived_courses=false", token=token)
    assert status == 200 and today_after["summary"]["completedThisWeekCount"] == 1, (
        f"completedThisWeekCount esperado=1: {today_after}"
    )
    print("    OK 5/8: Completar y contador semanal validados")

    # 6. Generar token ICS y leer feed RFC 5545 (CA-13)
    status, tok1, _ = req("POST", "/users/me/calendar-token", token=token)
    assert status == 200 and tok1.get("feedPath"), f"Generar ICS falló ({status}): {tok1}"
    feed_path_1 = tok1["feedPath"]

    status, ics_body, ics_headers = req("GET", feed_path_1, accept="text/calendar", full_url=True)
    assert status == 200, f"Leer ICS falló ({status}): {ics_body}"
    assert "text/calendar" in ics_headers.get("Content-Type", "").lower(), f"Content-Type inesperado: {ics_headers}"
    assert "BEGIN:VCALENDAR" in ics_body and "BEGIN:VEVENT" in ics_body
    assert "Smoke E2 Hoy Todo el Día" in ics_body
    assert "Smoke E2 Examen Rango" in ics_body
    assert "Smoke E2 Atrasada" not in ics_body, "Actividad completada no debe incluirse en el ICS"
    print("    OK 6/8: Enlace ICS generado y feed RFC 5545 solo-pendientes validado (CA-13)")

    # 7. Regenerar token e invalidar el anterior (404)
    status, tok2, _ = req("POST", "/users/me/calendar-token", token=token)
    assert status == 200 and tok2.get("feedPath") and tok2["feedPath"] != feed_path_1
    feed_path_2 = tok2["feedPath"]

    status, _, _ = req("GET", feed_path_1, accept="text/calendar", full_url=True)
    assert status == 404, f"Token ICS anterior debió responder 404, respondió {status}"

    status, ics_body_2, _ = req("GET", feed_path_2, accept="text/calendar", full_url=True)
    assert status == 200 and "BEGIN:VCALENDAR" in ics_body_2

    # 8. Revocar token y confirmar 404
    status, _, _ = req("DELETE", "/users/me/calendar-token", token=token)
    assert status == 204, f"Revocar ICS falló ({status})"

    status, _, _ = req("GET", feed_path_2, accept="text/calendar", full_url=True)
    assert status == 404, f"Token ICS revocado debió responder 404, respondió {status}"
    print("    OK 7/8: Regeneración y revocación ICS invalidadas correctamente (404)")

finally:
    for act_id in created_activities:
        req("DELETE", f"/activities/{act_id}", token=token)
    for course_id in created_courses:
        req("DELETE", f"/courses/{course_id}?activityAction=UNLINK", token=token)
    req("POST", "/auth/logout", {"refreshToken": refresh_token}, token=token)
    print("    OK 8/8: Datos de smoke limpiados y sesión revocada")

print("\nEscenario de Etapa 2 verificado con éxito en staging.")
PY
