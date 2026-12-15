# Servidores MCP recomendados para Semestr

Guía de servidores **Model Context Protocol (MCP)** recomendados para desarrollar Semestr con Antigravity.

## Resumen por etapa del proyecto

| Servidor MCP | Cuándo activarlo | Para qué sirve en Semestr | Transporte |
|---|---|---|---|
| **Context7** | Desde ahora (Etapa 0) | Consultar documentación oficial y actualizada de **Spring Boot 4.2**, **Spring Modulith 2.2**, **SpringDoc 3.2**, **PostgreSQL 18**, **React 19.3**, **Vite 8**, **TypeScript 6** y **Flutter 3.50** (evita mezclar APIs de Spring Boot 3 o Vite anteriores) | Streamable HTTP (`https://mcp.context7.com/mcp`) |
| **PostgreSQL (solo lectura)** | Desde Etapa 1 (`backend/`) | Inspeccionar tablas, `flyway_schema_history`, índices parciales (`WHERE deleted_at IS NULL`), `event_publication` de Spring Modulith y planes `EXPLAIN ANALYZE` sobre tu PostgreSQL 18 local | Stdio (`npx`) |
| **GitHub** | Desde Etapa 0 (CI/CD) | Gestionar PRs, paquetes GHCR y diagnosticar fallos de GitHub Actions | Stdio (`npx`) o Streamable HTTP |
| **Atlassian / Jira** | Desde Etapa 0 (gestión) | Leer épicas, historias y criterios de aceptación en Jira, enlazar claves (`SMTR-xx`) y actualizar estados de tickets | Streamable HTTP (`https://mcp.atlassian.com/v1/mcp`) |
| **SonarQube** | Al activar SonarQube en CI | Consultar Quality Gate, code smells, hotspots de seguridad y brechas de cobertura JaCoCo directamente desde el agente | Stdio (`docker` / `sonarqube-mcp-server`) |
| **Playwright** | Desde Etapa 1–2 (`web/`) | Verificar visualmente y depurar flujos en React 19.3 + Vite 8 + FullCalendar (y se integra con la suite funcional E2E Playwright del CI) | Stdio (`npx`) |
| **Dart / Flutter** | Desde Etapa 3 (`mobile/`) | Servidor MCP oficial integrado en Dart 3.14 / Flutter 3.50 (`dart mcp-server`): análisis estático, árbol de widgets, `pub` y pruebas | Stdio (`dart`) |

---

## Opción 1: Usar el plugin del proyecto (`.agents/plugins/semestr-mcp`)

El repositorio incluye un plugin listo para usar en [.agents/plugins/semestr-mcp/](../.agents/plugins/semestr-mcp/) que viene **deshabilitado por defecto** (`"disabled": true` en `plugin.json`) para no fallar si todavía no tienes levantado PostgreSQL local o Node.js 26.

Para activarlo en Antigravity CLI:

```bash
agy plugin enable semestr-mcp
```

> **Nota sobre el puerto de PostgreSQL:** `backend/compose.yaml` expone `'5432'` en un puerto dinámico para `spring-boot-docker-compose`. Si activas `postgres-local`, fija el mapeo a `'5432:5432'` en `backend/compose.yaml` o consulta el puerto asignado con `docker compose -f backend/compose.yaml port postgres 5432`.

---

## Opción 2: Configuración global (`~/.gemini/config/mcp_config.json`)

Si prefieres activar solo los servidores que necesites a nivel global (o añadir **GitHub** con tu token personal sin guardarlo en el repositorio), agrega los bloques deseados a `~/.gemini/config/mcp_config.json`:

```json
{
  "mcpServers": {
    "context7": {
      "url": "https://mcp.context7.com/mcp"
    },
    "postgres-local": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-postgres",
        "postgresql://semestr:secret@localhost:5432/semestr"
      ]
    },
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": {
        "GITHUB_PERSONAL_ACCESS_TOKEN": "ghp_reemplaza_con_tu_token"
      }
    },
    "atlassian-jira": {
      "url": "https://mcp.atlassian.com/v1/mcp"
    },
    "sonarqube": {
      "command": "docker",
      "args": [
        "run", "-i", "--rm",
        "-e", "SONARQUBE_TOKEN",
        "-e", "SONARQUBE_URL",
        "mcp/sonarqube"
      ],
      "env": {
        "SONARQUBE_URL": "https://tu-instancia-sonarqube",
        "SONARQUBE_TOKEN": "squ_reemplaza_con_tu_token"
      }
    },
    "playwright": {
      "command": "npx",
      "args": ["-y", "@playwright/mcp@latest"]
    },
    "dart": {
      "command": "dart",
      "args": ["mcp-server"]
    }
  }
}
```

## Buenas prácticas de seguridad

- **Nunca guardes tokens reales** (como `GITHUB_PERSONAL_ACCESS_TOKEN` o credenciales de bases de datos remotas) en archivos versionados del repositorio.
- Usa el MCP de PostgreSQL **únicamente contra tu base de datos local** de desarrollo y nunca contra producción.
- Activa solo los servidores de la etapa en curso (por ejemplo, `context7` + `postgres-local` ahora; suma `playwright` al iniciar `web/` y `dart` al iniciar `mobile/`) para mantener ligero el conjunto de herramientas en el contexto del agente.
