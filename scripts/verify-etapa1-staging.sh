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
echo "=== Paso B: Smoke E2E de Etapa 1 (Auth -> 2 Cursos -> 3 Actividades -> Filtros -> Completar/Reabrir -> Limpieza) ==="
python3 - "${BACKEND_URL}" <<'PY'
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone

base = sys.argv[1].rstrip("/") + "/api/v1"


def req(method, path, payload=None, token=None):
    url = base + path
    headers = {"Accept": "application/json"}
    data = None
    if payload is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(payload).encode("utf-8")
    if token:
        headers["Authorization"] = f"Bearer {token}"
    request = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(request, timeout=20) as resp:
            raw = resp.read().decode("utf-8")
            body = json.loads(raw) if raw else None
            return resp.status, body
    except urllib.error.HTTPError as err:
        raw = err.read().decode("utf-8", errors="replace")
        try:
            body = json.loads(raw) if raw else None
        except Exception:
            body = raw
        return err.code, body


email = f"smoke.etapa1.{int(time.time())}@semestr-qa.example.com"
password = "SmokePassword123!"

# 1. Registro + Login
status, reg = req("POST", "/auth/register", {
    "name": "Estudiante Smoke Etapa 1",
    "email": email,
    "password": password,
    "termsAccepted": True,
    "minimumAgeConfirmed": True,
})
assert status == 201, f"Registro falló ({status}): {reg}"
print(f"    OK 1/7: Usuario registrado ({reg['id']})")

status, login = req("POST", "/auth/login", {"email": email, "password": password})
assert status == 200 and login.get("accessToken"), f"Login falló ({status}): {login}"
token = login["accessToken"]
refresh_token = login["refreshToken"]
print("    OK 2/7: Login JWT correcto")

created_activities = []
created_courses = []

try:
    # 2. Crear 2 cursos
    status, c1 = req("POST", "/courses", {"name": "Cálculo II", "code": "MAT-201", "color": "#2563EB"}, token)
    assert status == 201, f"Crear curso 1 falló ({status}): {c1}"
    created_courses.append(c1["id"])

    status, c2 = req("POST", "/courses", {"name": "Programación Web", "code": "INF-302", "color": "#059669"}, token)
    assert status == 201, f"Crear curso 2 falló ({status}): {c2}"
    created_courses.append(c2["id"])
    print("    OK 3/7: 2 cursos creados")

    now = datetime.now(timezone.utc).replace(microsecond=0)
    future_due = (now + timedelta(days=2)).isoformat().replace("+00:00", "Z")
    exam_start = (now - timedelta(minutes=20)).isoformat().replace("+00:00", "Z")
    exam_end = (now + timedelta(minutes=40)).isoformat().replace("+00:00", "Z")
    past_due = (now - timedelta(days=1)).isoformat().replace("+00:00", "Z")

    # 3. Crear 3 actividades (rápida, examen con endDate, atrasada)
    status, a_quick = req("POST", "/activities", {
        "title": "Resumen lectura rápida",
        "dueDate": future_due,
    }, token)
    assert status == 201, f"Captura rápida falló ({status}): {a_quick}"
    assert a_quick["type"] == "TAREA" and a_quick["priority"] == "MEDIA" and a_quick["allDay"] is False
    created_activities.append(a_quick["id"])

    status, a_exam = req("POST", "/activities", {
        "title": "Examen parcial en curso",
        "courseId": c1["id"],
        "type": "EXAMEN",
        "priority": "ALTA",
        "dueDate": exam_start,
        "endDate": exam_end,
    }, token)
    assert status == 201, f"Actividad examen falló ({status}): {a_exam}"
    assert a_exam["overdue"] is False, f"Examen con endDate futuro no debe estar atrasado: {a_exam}"
    created_activities.append(a_exam["id"])

    status, a_overdue = req("POST", "/activities", {
        "title": "Informe atrasado",
        "courseId": c2["id"],
        "type": "TAREA",
        "priority": "ALTA",
        "dueDate": past_due,
    }, token)
    assert status == 201, f"Actividad atrasada falló ({status}): {a_overdue}"
    assert a_overdue["overdue"] is True, f"Actividad pasada debe marcarse overdue=true: {a_overdue}"
    created_activities.append(a_overdue["id"])
    print("    OK 4/7: 3 actividades creadas (captura rápida ACT-10, examen CA-08, atrasada CA-03)")

    # 4. Filtros y búsqueda q
    status, overdue_list = req("GET", "/activities?overdue=true&include_archived_courses=false", token=token)
    assert status == 200 and overdue_list["totalElements"] == 1, f"Filtro overdue=true falló: {overdue_list}"

    q_param = urllib.parse.quote("lectura")
    status, search_list = req("GET", f"/activities?q={q_param}", token=token)
    assert status == 200 and search_list["totalElements"] == 1, f"Búsqueda q falló: {search_list}"
    print("    OK 5/7: Filtros combinables, overdue=true y búsqueda q correctos")

    # 5. Completar y reabrir actividad vencida (CA-02, RN-05, RN-07)
    status, completed = req("POST", f"/activities/{a_overdue['id']}/complete", token=token)
    assert status == 200 and completed["status"] == "COMPLETADA" and completed["completedAt"] is not None
    assert completed["overdue"] is False

    status, completed_page = req("GET", "/activities?status=COMPLETADA", token=token)
    assert status == 200 and completed_page["totalElements"] == 1

    status, reopened = req("POST", f"/activities/{a_overdue['id']}/reopen", token=token)
    assert status == 200 and reopened["status"] == "PENDIENTE" and reopened["completedAt"] is None
    assert reopened["overdue"] is True, f"Al reabrir vencida debe volver overdue=true: {reopened}"
    print("    OK 6/7: Completar, consultar /completed y reabrir vencida verificados")

finally:
    # 6. Limpieza de actividades, cursos y sesión
    for act_id in created_activities:
        req("DELETE", f"/activities/{act_id}", token=token)
    for course_id in created_courses:
        req("DELETE", f"/courses/{course_id}?activityAction=UNLINK", token=token)
    req("POST", "/auth/logout", {"refreshToken": refresh_token}, token=token)
    print("    OK 7/7: Datos de smoke limpiados y sesión revocada")

print("\nEscenario de Etapa 1 verificado con éxito en staging.")
PY
