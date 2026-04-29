# Anomaly Reporting System

[![PHP](https://img.shields.io/badge/PHP-7.4+-777BB4?logo=php&logoColor=white)](https://www.php.net/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Bootstrap](https://img.shields.io/badge/Bootstrap-5.3-7952B3?logo=bootstrap&logoColor=white)](https://getbootstrap.com/)
[![Leaflet](https://img.shields.io/badge/Leaflet-1.9-199900?logo=leaflet&logoColor=white)](https://leafletjs.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

## Overview

A full-stack web application for reporting, tracking, and managing infrastructure anomalies within an electrical utility field operations environment. The system provides geospatial visualization via interactive Leaflet maps, real-time status tracking with filterable report listings, Excel export capabilities, JWT-secured authentication with role-based access control, and an integrated messaging module for field team coordination.

The application follows a Model-View-Controller (MVC) architecture with a PHP REST API backend and a single-page application (SPA) frontend, designed for multi-environment deployment with automatic development/production detection.

## System Architecture

```
Client (Browser SPA)
    index.html                  Single-page application shell
    js/config.js                Environment-aware API URL resolver
    js/auth.js                  JWT token management
    js/map.js                   Leaflet geospatial rendering
    js/reports.js               Report CRUD + table rendering
    js/chat.js                  Real-time messaging
    js/error-handler.js         Centralized error management
        |
        | HTTP/REST (JSON)
        v
API Backend (PHP Front Controller)
    index.php                   Request router (controller/action dispatch)
    config/config.php           Environment detection + configuration
    config/database.php         PDO connection factory (env-var driven)
    controllers/                7 controllers (auth, users, reports, catalog, chat, map, export)
    models/                     5 domain models (User, Report, Catalog, Chat)
    utils/                      JWT handler, logger, validator, API response, upload manager
```

### Design Patterns

| Pattern | Implementation | Purpose |
|---------|---------------|---------|
| **Front Controller** | `cfeapirest/index.php` | Single entry point routing all API requests |
| **MVC** | `models/` + `controllers/` + frontend SPA | Separation of data, logic, and presentation |
| **Repository** | Model classes with PDO | Database abstraction per domain entity |
| **Strategy** | `config.php` environment detection | Runtime configuration switching |
| **Factory** | `database.php` | PDO connection instantiation |

## Functional Modules

| Module | Backend Controller | Frontend Module | Description |
|--------|-------------------|-----------------|-------------|
| **Authentication** | `auth_controller.php` | `auth.js` | JWT login/register with role verification |
| **User Management** | `user_controller.php` | -- | User CRUD, profile management |
| **Anomaly Reports** | `report_controller.php` | `reports.js` | Full CRUD with image upload, status tracking, pagination |
| **Geospatial Map** | `map_controller.php` | `map.js` | Leaflet map with GPS markers, status-based filtering |
| **Anomaly Catalog** | `catalog_controller.php` | `new-report.js` | Groups, anomaly types, materials taxonomy |
| **Data Export** | `export_controller.php` | `reports.js` | Single and batch Excel export (PhpSpreadsheet) |
| **Team Chat** | `chat_controller.php` | `chat.js` | Global and direct messaging, read receipts |

## Technology Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Backend Language | PHP | 7.4+ |
| Database | MySQL | 8.0 (PDO) |
| Authentication | JWT (custom handler) | -- |
| Excel Export | PhpSpreadsheet | via Composer |
| Frontend Framework | Bootstrap | 5.3 |
| Maps | Leaflet.js | 1.9.3 |
| Icons | Font Awesome | 6.4 |
| Deployment | Apache + .htaccess | -- |

## Security Implementation

| Measure | Details |
|---------|---------|
| **Authentication** | JWT tokens with configurable expiration (24h default) |
| **Credential Storage** | Environment variables; no hardcoded credentials |
| **CORS** | Configurable allowed origins per environment |
| **Rate Limiting** | Production-only IP-based request throttling |
| **Input Validation** | Centralized `validator.php` utility |
| **Error Handling** | Environment-aware error display (suppressed in production) |
| **Request Logging** | Timestamped API request audit trail with execution timing |

## Project Structure

```
anomaly-reporting-system/
    .env.example                            # Environment variable template
    .htaccess                               # Apache URL rewriting

    cfeapirest/                             # Backend (PHP REST API)
        index.php                           # Front Controller / Router
        composer.json                       # Dependencies
        config/
            config.php                      # Environment-aware configuration
            database.php                    # PDO connection factory
        controllers/
            auth_controller.php             # Authentication
            user_controller.php             # User management
            report_controller.php           # Report CRUD
            catalog_controller.php          # Anomaly catalogs
            chat_controller.php             # Messaging
            map_controller.php              # Geospatial data
            export_controller.php           # Excel export
        models/
            User.php                        # User entity
            Report.php                      # Report entity
            Report_extension.php            # Report extended operations
            Catalog.php                     # Catalog entity
            Chat.php                        # Chat entity
        utils/
            api_response.php                # Standardized JSON responses
            auth.php                        # JWT middleware
            jwt_handler.php                 # JWT encode/decode
            logger.php                      # Centralized logging
            upload_manager.php              # File upload handling
            validator.php                   # Input validation

    index.html                              # Main SPA page
    new-report.html                         # Report creation form
    css/
        styles.css                          # Application styles
        map-styles.css                      # Map-specific styles
    js/
        config.js                           # Environment config (dev/prod)
        auth.js                             # Authentication module
        main.js                             # App initialization
        map.js                              # Leaflet map rendering
        reports.js                          # Report management
        chat.js                             # Messaging module
        new-report.js                       # Report form handler
        error-handler.js                    # Error management
    img/                                    # Static assets
```

## Installation

### Prerequisites

- PHP 7.4+ with PDO MySQL extension
- MySQL 8.0
- Apache with mod_rewrite enabled
- Composer (for PHP dependencies)

### Setup

```bash
# 1. Clone the repository
git clone https://github.com/LeoDiaz-DataSc/anomaly-reporting-system.git
cd anomaly-reporting-system

# 2. Install PHP dependencies
cd cfeapirest
composer install

# 3. Configure environment
cp ../.env.example ../.env
# Edit .env with your database credentials and JWT secret

# 4. Import database schema
mysql -u root -p < database/schema.sql

# 5. Configure Apache virtual host or place in htdocs/
```

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_ENV` | Application environment | `development` |
| `PROD_DOMAIN` | Production domain for auto-detection | `your-domain.com` |
| `DB_HOST` | Database host | `localhost` |
| `DB_NAME` | Database name | `cfe_app` |
| `DB_USER` | Database username | `root` |
| `DB_PASS` | Database password | (empty) |
| `JWT_SECRET` | JWT signing secret | (must be set) |
| `BASE_URL` | API base URL | `http://localhost/cfeapirest/` |
| `CORS_ORIGINS` | Comma-separated allowed origins | `*` |

## Roadmap

- [ ] Database schema SQL file for public setup
- [ ] Docker containerization (PHP-FPM + Nginx + MySQL)
- [ ] Migrate frontend to React SPA
- [ ] WebSocket integration for real-time chat
- [ ] Automated test suite (PHPUnit)
- [ ] OpenAPI / Swagger documentation
- [ ] Cloud deployment (Azure App Service)

## License

MIT License. See [LICENSE](./LICENSE).

**Developed by [Diego Leobardo Diaz Hernandez](https://github.com/LeoDiaz-DataSc)**

---

# Version en Espanol

## Descripcion General

Aplicacion web full-stack para el reporte, seguimiento y gestion de anomalias en infraestructura dentro de un entorno de operaciones de campo de una empresa de servicios electricos. El sistema provee visualizacion geoespacial mediante mapas interactivos Leaflet, seguimiento de estado en tiempo real con listados filtrables, capacidades de exportacion a Excel, autenticacion segura con JWT y control de acceso basado en roles, y un modulo de mensajeria integrado para coordinacion de equipos de campo.

La aplicacion sigue una arquitectura Modelo-Vista-Controlador (MVC) con un backend de API REST en PHP y un frontend de aplicacion de pagina unica (SPA), disenada para despliegue multi-entorno con deteccion automatica desarrollo/produccion.

## Arquitectura del Sistema

```
Cliente (SPA en Navegador)
    index.html                  Shell de aplicacion de pagina unica
    js/config.js                Resolutor de URL de API consciente del entorno
    js/auth.js                  Gestion de tokens JWT
    js/map.js                   Renderizado geoespacial Leaflet
    js/reports.js               CRUD de reportes + renderizado de tabla
    js/chat.js                  Mensajeria en tiempo real
        |
        | HTTP/REST (JSON)
        v
Backend API (Front Controller PHP)
    index.php                   Enrutador de solicitudes
    config/config.php           Deteccion de entorno + configuracion
    config/database.php         Fabrica de conexion PDO (dirigida por env vars)
    controllers/                7 controladores
    models/                     5 modelos de dominio
    utils/                      JWT, logger, validador, respuesta API, gestor de uploads
```

### Patrones de Diseno

| Patron | Implementacion | Proposito |
|--------|---------------|-----------|
| **Front Controller** | `cfeapirest/index.php` | Punto unico de entrada para todas las solicitudes API |
| **MVC** | `models/` + `controllers/` + SPA frontend | Separacion de datos, logica y presentacion |
| **Repository** | Clases modelo con PDO | Abstraccion de base de datos por entidad de dominio |
| **Strategy** | Deteccion de entorno en `config.php` | Cambio de configuracion en tiempo de ejecucion |
| **Factory** | `database.php` | Instanciacion de conexion PDO |

## Modulos Funcionales

| Modulo | Controlador Backend | Modulo Frontend | Descripcion |
|--------|-------------------|-----------------|-------------|
| **Autenticacion** | `auth_controller.php` | `auth.js` | Login/registro JWT con verificacion de roles |
| **Gestion de Usuarios** | `user_controller.php` | -- | CRUD de usuarios, gestion de perfil |
| **Reportes de Anomalias** | `report_controller.php` | `reports.js` | CRUD completo con carga de imagenes, seguimiento de estado |
| **Mapa Geoespacial** | `map_controller.php` | `map.js` | Mapa Leaflet con marcadores GPS, filtrado por estado |
| **Catalogo de Anomalias** | `catalog_controller.php` | `new-report.js` | Grupos, tipos de anomalia, taxonomia de materiales |
| **Exportacion de Datos** | `export_controller.php` | `reports.js` | Exportacion a Excel individual y por lotes |
| **Chat de Equipo** | `chat_controller.php` | `chat.js` | Mensajeria global y directa, confirmaciones de lectura |

## Implementacion de Seguridad

| Medida | Detalles |
|--------|---------|
| **Autenticacion** | Tokens JWT con expiracion configurable (24h por defecto) |
| **Almacenamiento de Credenciales** | Variables de entorno; sin credenciales en codigo fuente |
| **CORS** | Origenes permitidos configurables por entorno |
| **Limitacion de Tasa** | Estrangulamiento de solicitudes por IP solo en produccion |
| **Validacion de Entrada** | Utilidad centralizada `validator.php` |
| **Registro de Solicitudes** | Rastro de auditoria con marcas de tiempo y medicion de ejecucion |

## Variables de Entorno

| Variable | Descripcion | Valor por Defecto |
|----------|-------------|-------------------|
| `APP_ENV` | Entorno de la aplicacion | `development` |
| `PROD_DOMAIN` | Dominio de produccion para auto-deteccion | `your-domain.com` |
| `DB_HOST` | Host de base de datos | `localhost` |
| `DB_NAME` | Nombre de base de datos | `cfe_app` |
| `DB_USER` | Usuario de base de datos | `root` |
| `DB_PASS` | Contrasena de base de datos | (vacio) |
| `JWT_SECRET` | Secreto de firma JWT | (debe configurarse) |

## Hoja de Ruta

- [ ] Archivo SQL de esquema de base de datos para configuracion publica
- [ ] Contenedorizacion con Docker (PHP-FPM + Nginx + MySQL)
- [ ] Migrar frontend a React SPA
- [ ] Integracion WebSocket para chat en tiempo real
- [ ] Suite de pruebas automatizadas (PHPUnit)
- [ ] Documentacion OpenAPI / Swagger
- [ ] Despliegue en la nube (Azure App Service)

**Desarrollado por [Diego Leobardo Diaz Hernandez](https://github.com/LeoDiaz-DataSc)**
