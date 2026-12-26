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

if [[ "${BACKEND_URL}" != https://* || "${WEB_URL}" != https://* ]]; then
  echo "ERROR (RNF-02): Ambas URLs deben usar https://."
  exit 1
fi

echo "==> 1. Verificando /actuator/health en ${BACKEND_URL} (tolerando cold start hasta 3 min)..."
HEALTH_OK=false
for i in $(seq 1 36); do
  BODY="$(curl -fsS --max-time 10 "${BACKEND_URL}/actuator/health" || true)"
  if echo "${BODY}" | grep -q '"UP"'; then
    echo "    OK (intento ${i}): ${BODY}"
    HEALTH_OK=true
    break
  fi
  echo "    Esperando backend (${i}/36)..."
  sleep 5
done

if [[ "${HEALTH_OK}" != "true" ]]; then
  echo "ERROR: ${BACKEND_URL}/actuator/health no respondió UP a tiempo."
  exit 1
fi

echo "==> 2. Verificando OpenAPI (/v3/api-docs) y Swagger UI..."
OPENAPI_OK=false
for i in $(seq 1 6); do
  if curl -fsS --max-time 30 "${BACKEND_URL}/v3/api-docs" | grep -q '"openapi"' && \
     curl -fsS --max-time 30 -o /dev/null "${BACKEND_URL}/swagger-ui/index.html"; then
    OPENAPI_OK=true
    break
  fi
  echo "    Reintentando OpenAPI/Swagger (${i}/6)..."
  sleep 5
done
if [[ "${OPENAPI_OK}" != "true" ]]; then
  echo "ERROR: OpenAPI (/v3/api-docs) o Swagger UI no respondieron a tiempo."
  exit 1
fi
echo "    OK: OpenAPI y Swagger UI accesibles."

echo "==> 3. Verificando CORS restringido (RNF-06)..."
ALLOWED_HEADERS="$(curl -fsSI --max-time 15 -X OPTIONS "${BACKEND_URL}/v3/api-docs" \
  -H "Origin: ${WEB_URL}" \
  -H "Access-Control-Request-Method: GET")"
if ! echo "${ALLOWED_HEADERS}" | grep -qi "access-control-allow-origin: ${WEB_URL}"; then
  echo "ERROR: Falta Access-Control-Allow-Origin para ${WEB_URL}."
  exit 1
fi

DENIED_HEADERS="$(curl -sI --max-time 15 -X OPTIONS "${BACKEND_URL}/v3/api-docs" \
  -H "Origin: https://unauthorized.example.com" \
  -H "Access-Control-Request-Method: GET")"
if echo "${DENIED_HEADERS}" | grep -qi "access-control-allow-origin:"; then
  echo "ERROR: El backend permitió un origen no autorizado."
  exit 1
fi
echo "    OK: CORS permite ${WEB_URL} y rechaza orígenes externos."

echo "==> 4. Verificando Web en Vercel (${WEB_URL}) y rewrites SPA (/agenda, /completed, /courses)..."
curl -fsS --max-time 15 -o /dev/null "${WEB_URL}/"
curl -fsS --max-time 15 -o /dev/null "${WEB_URL}/agenda"
curl -fsS --max-time 15 -o /dev/null "${WEB_URL}/completed"
curl -fsS --max-time 15 -o /dev/null "${WEB_URL}/courses"
echo "    OK: Frontend Web y rutas SPA responden 200."

echo "Verificación de staging completada con éxito."
