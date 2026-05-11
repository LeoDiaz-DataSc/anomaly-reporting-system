# Security Policy (ISO 27001 Alignment)

## Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| v1.0.x  | :white_check_mark: |
| v0.9.x  | :x:                |

## Reporting a Vulnerability

Por favor, no reporte vulnerabilidades de seguridad a través de issues públicos de GitHub.
Envíe un correo a [security@example.com](mailto:security@example.com). Reportaremos la recepción en 24 horas y proporcionaremos una estimación de resolución técnica.

## Enterprise Security Features
- **API Security**: Protección nativa en PHP para evitar inyecciones SQL usando PDO preparado.
- **Environment Handling**: Separación estricta de credenciales de base de datos (`.env` equivalentes) fuera del código fuente público.
- **JWT Implementation**: Autenticación nativa para el backend sin depender de frameworks de terceros, demostrando seguridad desde cero.
