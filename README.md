# Sistema de Gestión Universitaria · Full Stack

Aplicación académica que integra **React + Vite** (frontend), **Spring Boot 4 + Spring Security** (backend) y **PostgreSQL 18** (base de datos).

Incluye autenticación por sesiones con cookie `HttpOnly`, autorización por roles (`ADMIN`, `DOCENTE`, `ESTUDIANTE`), CRUD de estudiantes con `useReducer`, búsqueda en tiempo real, contadores, calificaciones por curso y rutas protegidas.

---

## 1. Requisitos

| Herramienta | Versión usada |
| --- | --- |
| Java | 21 |
| Maven | Wrapper incluido (`mvnw.cmd`) |
| Node.js | 24 |
| PostgreSQL | 18 (puerto 5432) |

## 2. Base de datos

Crea la base de datos (una sola vez):

```sql
CREATE DATABASE sistema_universitario;
```

Puedes hacerlo desde pgAdmin o con `psql`:

```bash
"C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -c "CREATE DATABASE sistema_universitario;"
```

### Credenciales de la aplicación

`backend/src/main/resources/application.properties` lee variables de entorno con valores por defecto:

```properties
spring.datasource.url=${DB_URL:jdbc:postgresql://localhost:5432/sistema_universitario}
spring.datasource.username=${DB_USERNAME:postgres}
spring.datasource.password=${DB_PASSWORD:postgres}
```

Edita el valor por defecto o define las variables antes de arrancar:

```powershell
$env:DB_PASSWORD="tu_contraseña"
```

> Hibernate usa `ddl-auto=update`: las tablas `usuarios`, `estudiantes`, `cursos` y `calificaciones` se crean automáticamente en el primer arranque.

> **Seguridad:** evita compartir `application.properties` con credenciales reales. Para producción usa las variables `DB_USERNAME` y `DB_PASSWORD` (o un archivo de configuración no versionado).

## 3. Ejecutar el backend

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

API disponible en `http://localhost:8081/api`.

En el primer arranque, `DataInitializer` inserta datos de demostración (solo si la base está vacía):

| Rol | Usuario | Contraseña |
| --- | --- | --- |
| Administrador | `admin` | `admin123` |
| Docente | `docente` | `docente123` |
| Estudiante | `estudiante` | `estudiante123` |

## 4. Ejecutar el frontend

```powershell
cd frontend-universidad
npm install
npm run dev
```

Abre `http://localhost:5173`.

> Usa `localhost` (no `127.0.0.1`) para abrir el frontend: la cookie de sesión es `SameSite=Lax` y el API también corre en `localhost`, de modo que el navegador la envía en cada petición.

Si la API corre en otro puerto, crea `frontend-universidad/.env`:

```env
VITE_API_URL=http://localhost:8081/api
```

## 5. Estructura del proyecto

```text
TareaTaller Integracion Front Back/
├── backend/
│   ├── src/main/java/com/universidad/sistema/
│   │   ├── config/          # SecurityConfig (CORS, roles, sesiones) + DataInitializer
│   │   ├── controller/      # Auth, Estudiante, Curso, Calificacion
│   │   ├── dto/             # Request/Response DTOs con Bean Validation
│   │   ├── exception/       # Manejo global de errores (400/401/403/404/409)
│   │   ├── model/           # Entidades JPA
│   │   ├── repository/      # Spring Data JPA
│   │   └── service/         # Lógica de negocio + UserDetailsService
│   └── src/main/resources/application.properties
├── frontend-universidad/
│   ├── src/
│   │   ├── components/      # Layout, formulario, lista, buscador, contador, iconos
│   │   ├── context/         # AuthContext
│   │   ├── pages/           # Login, DashboardAdmin, VistaDocente, VistaEstudiante
│   │   ├── reducers/        # estudianteReducer
│   │   └── services/        # fetch centralizado (credentials: include)
│   └── ...
├── postman/                 # Colección de pruebas de API
├── database/                # Script SQL de creación
└── docs/                    # Informe, evidencias y capturas
```

## 6. Endpoints principales

| Método | Ruta | Acceso |
| --- | --- | --- |
| POST | `/api/auth/login` | Público |
| GET | `/api/auth/me` | Autenticado |
| POST | `/api/auth/logout` | Público (invalida sesión) |
| GET | `/api/estudiantes` | ADMIN, DOCENTE |
| GET | `/api/estudiantes/{id}` | ADMIN, DOCENTE |
| GET | `/api/estudiantes/mi-perfil` | ESTUDIANTE |
| POST | `/api/estudiantes` | ADMIN |
| PUT | `/api/estudiantes/{id}` | ADMIN |
| DELETE | `/api/estudiantes/{id}` | ADMIN |
| GET | `/api/cursos` | ADMIN, DOCENTE, ESTUDIANTE |
| GET | `/api/calificaciones` | ADMIN (todas), DOCENTE (todas), ESTUDIANTE (propias) |
| POST | `/api/calificaciones` | DOCENTE |
| PUT | `/api/calificaciones/{id}` | DOCENTE |
| DELETE | `/api/calificaciones/{id}` | DOCENTE |

La sesión se transporta en la cookie `JSESSIONID` (`HttpOnly`, `SameSite=Lax`, expiración 30 min). El frontend usa `credentials: 'include'` en todas las peticiones y CORS permite `http://localhost:5173`.

## 7. Pruebas rápidas con PowerShell

```powershell
# 1. Login y guardar cookie en un archivo
'{"username":"admin","password":"admin123"}' | Set-Content login.json
curl.exe -c cookies.txt -H "Content-Type: application/json" `
  --data-binary "@login.json" `
  http://localhost:8081/api/auth/login

# 2. Consultar estudiantes con la cookie
curl.exe -b cookies.txt http://localhost:8081/api/estudiantes

# 3. Verificar que sin cookie devuelve 401
curl.exe -i http://localhost:8081/api/estudiantes

# 4. Logout
curl.exe -b cookies.txt -X POST http://localhost:8081/api/auth/logout
```

También se puede ejecutar la colección completa con el runner oficial de Postman:

```powershell
npx newman run postman/SistemaUniversitario.postman_collection.json
```

## 8. Decisiones de seguridad

- Contraseñas cifradas con **BCrypt**; nunca se devuelven en los DTO.
- Sesión renovada al autenticar (`changeSessionId`) para mitigar *session fixation*.
- `POST /api/auth/logout` invalida la sesión en el servidor, limpia el `SecurityContext` y expira la cookie (`Max-Age=0`).
- Protección de rutas en dos capas: `ProtectedRoute` en React y `authorizeHttpRequests` en Spring Security.
- Un estudiante solo puede consultar sus propias calificaciones (filtro por `usuario_id`).
- CSRF está deshabilitado en esta práctica porque la API se consume desde otro origen con cookies; en producción se recomienda `CookieCsrfTokenRepository` + cabecera `X-XSRF-TOKEN`.

## 9. Documentación adicional

- [`docs/INFORME.md`](docs/INFORME.md): informe con pruebas y respuestas al cuestionario.
- [`docs/INFORME-Grupo04.pdf`](docs/INFORME-Grupo04.pdf): informe en PDF listo para entregar.
- [`postman/SistemaUniversitario.postman_collection.json`](postman/SistemaUniversitario.postman_collection.json): colección para probar la API.

## 10. Equipo

**Grupo 04** — Taller de construcción de software web

| Integrante |
| --- |
| Chavez Cerna, Joshua Nicolas |
| **Guevara Chávez, Luis Rodrigo** (coordinador) |
| Montes Ramos, Carol |
| Toro Vargas, Karlo Andrés |
| Núñez Cardenas, Ivan Joaquin |

**Docente:** Candela Arce, David Felix  
**Lima — 2026**
