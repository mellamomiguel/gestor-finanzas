# Finanzas personales

Aplicación mobile-first para controlar dinero disponible, ahorros, gastos, nóminas, inversiones y transferencias.

La aplicación es local-first: los datos se guardan en SQLite en el dispositivo y no existe backend, registro ni login.

## Requisitos

- Node.js compatible con Expo SDK 57.
- npm.
- Expo Go para probarla en Android o iOS, o un emulador configurado.

## Instalación

```bash
npm install
```

## Ejecución

```bash
npm start
```

Comandos directos:

```bash
npm run android
npm run ios
npm run web
```

En el primer arranque se muestra el onboarding para crear la cuenta principal e indicar el saldo inicial. También se puede crear una cuenta de ahorro opcional.

## Comprobaciones

```bash
npm run typecheck
npm test -- --runInBand
npx expo-doctor
npx expo export --platform web
```

## Funcionalidades

- Inicio con dinero total, disponible, ahorros y balance mensual.
- Ciclo de gasto desde la última nómina.
- Registro rápido de gastos, ingresos, nóminas, inversiones y transferencias.
- Edición y eliminación de movimientos.
- Histórico con filtros por tipo y búsqueda de texto.
- Análisis mensual, anual, por categoría, por nómina e inversiones.
- Gastos recurrentes con confirmación antes de crear el movimiento.
- Gestión de cuentas y categorías.
- Exportación de copia completa en JSON.
- Restauración de copias reemplazando los datos actuales.
- Exportación de movimientos en CSV.
- Tema claro, oscuro y automático según el sistema.
- Funcionamiento offline.

## Reglas financieras

Las cantidades monetarias se almacenan siempre como enteros en céntimos.

```text
32,50 EUR -> 3250
```

Reglas principales:

- Una transferencia solo modifica los saldos de las cuentas origen y destino.
- Una transferencia no cuenta como ingreso ni como gasto.
- Una inversión saliente no cuenta como gasto.
- Una inversión entrante no cuenta como ingreso ordinario.
- Una nómina sí cuenta como ingreso y comienza un nuevo ciclo.
- El saldo inicial no cuenta como ingreso.
- El ahorro generado es ingresos ordinarios menos gastos.
- El ahorro total es el saldo actual de las cuentas de tipo `savings`.
- El dinero total es la suma de los saldos de todas las cuentas activas.
- Los saldos pueden ser negativos.

## Arquitectura

```text
app/       Pantallas y navegación Expo Router
src/components/  Componentes visuales reutilizables
src/context/     Estado local de la aplicación
src/data/        SQLite, migraciones y repositories
src/domain/      Fórmulas financieras y reglas de recurrentes
src/schemas/     Validaciones Zod
src/types/       Tipos de dominio
src/utils/       Fechas, IDs y utilidades monetarias
tests/           Tests unitarios y de componentes
```

La UI no contiene SQL ni fórmulas financieras complejas. El acceso a SQLite está encapsulado en `src/data/repositories.ts` y los cálculos están centralizados en `src/domain/finance.ts`.

## Base de datos

La base de datos se llama `finanzas.db` y contiene:

- `accounts`
- `categories`
- `transactions`
- `recurring_rules`
- `app_settings`

Las migraciones iniciales y los índices se gestionan en `src/data/database.ts`.

## Tests

Los tests cubren:

- Saldos iniciales y saldos negativos.
- Ingresos, gastos, nóminas e inversiones.
- Transferencias entre cuentas.
- Dinero disponible, ahorro total y dinero total.
- Ciclos de nómina.
- Tasas y comparaciones mensuales.
- Desglose por categorías.
- Fechas y equivalentes mensuales de recurrentes.
- Formato monetario en la UI.

## Fuera de alcance

La versión actual no incluye conexión bancaria, sincronización cloud, login, presupuestos, objetivos de ahorro, portfolio de inversiones, cotizaciones bursátiles, OCR ni notificaciones push.
