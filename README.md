# Antigravity Limits Monitor (Antigravity 2.0 Plugin)

<img width="1919" height="1079" alt="Screenshot_29" src="https://github.com/user-attachments/assets/eacc8d33-0093-4617-b52d-b67e2d7c865a" />


[<img src="https://i.imgur.com/5pMWd0V.png" width="20" align="absmiddle" /> English](#english) · [<img src="https://i.imgur.com/MK5EPMW.png" width="20" align="absmiddle" /> Español](#español)

---

<a id="english"></a>

## <img src="https://i.imgur.com/5pMWd0V.png" width="22" align="absmiddle" /> English

Real-time **5-hour** and **weekly** model quota HUD for **Antigravity 2.0** (Gemini, Claude & GPT models), built as an Antigravity Plugin + MCP App.

### Features

- **Live Quota Telemetry**: Connects directly to the running Antigravity local hub (`~/.gemini/antigravity/daemon/hub_*.json`) and refreshes automatically every 5 seconds.
- **Auxiliary Pane & Global View**: Open it alongside your chat via `+ → Plugins → Limits Monitor` or full-page from the left sidebar.
- **Color Thresholds**:
  - `> 50%`: Orange
  - `≤ 50%`: Yellow warning
  - `≤ 15%`: Red alert (ring, bar & percentage)
- **Multilingual UI (`EN / ES`)**: Built-in language switcher in the header (English by default).
- **Customizable HUD**:
  - Global opacity slider (`30%` – `100%`)
  - `Remaining %` / `Used %` toggle
  - Collapsible model group cards & per-model quota breakdown

### Requirements

- [Node.js](https://nodejs.org/) (v18+ recommended)
- Antigravity 2.0

### Installation (1 Command)

#### Windows

**(PowerShell)**
```powershell
git clone --depth 1 https://github.com/ZeroCool22/AG-2.0-Limits-Monitor.git "$env:USERPROFILE\.gemini\config\plugins\antigravity-limits-monitor"
```

**(CMD)**
```cmd
git clone --depth 1 https://github.com/ZeroCool22/AG-2.0-Limits-Monitor.git "%USERPROFILE%\.gemini\config\plugins\antigravity-limits-monitor"
```

#### Linux / macOS
```bash
git clone --depth 1 https://github.com/ZeroCool22/AG-2.0-Limits-Monitor.git ~/.gemini/config/plugins/antigravity-limits-monitor
```

Restart **Antigravity 2.0** after installing so the plugin appears in the menu.

### Usage

- **Side Panel**: Click **`+`** in the right Auxiliary Pane → **`Plugins`** → **`Limits Monitor`**.
- **Full Page**: Click **`Limits Monitor`** in the left sidebar.

### Development (Optional)

```bash
pnpm install
pnpm run typecheck
pnpm run build
```

---

<a id="español"></a>

## <img src="https://i.imgur.com/MK5EPMW.png" width="22" align="absmiddle" /> Español

HUD en tiempo real para monitorear las cuotas de **5 horas** y **semanal** en **Antigravity 2.0** (modelos Gemini, Claude y GPT), desarrollado como Plugin de Antigravity + MCP App.

### Características

- **Telemetría en vivo**: Se conecta directamente al hub local de Antigravity (`~/.gemini/antigravity/daemon/hub_*.json`) y se actualiza automáticamente cada 5 segundos.
- **Panel lateral y vista completa**: Abrilo al lado del chat desde `+ → Plugins → Limits Monitor` o a pantalla completa desde el sidebar izquierdo.
- **Umbrales de color**:
  - `> 50%`: Naranja
  - `≤ 50%`: Amarillo de advertencia
  - `≤ 15%`: Rojo de alerta (anillo, barra y porcentaje)
- **Interfaz multilingüe (`EN / ES`)**: Selector de idioma integrado arriba a la derecha (inglés por defecto).
- **HUD personalizable**:
  - Barra deslizante de opacidad global (`30%` – `100%`)
  - Selector `Disponible %` / `Usado %`
  - Tarjetas de grupos colapsables y desglose de cuota por modelo

### Requisitos

- [Node.js](https://nodejs.org/) (v18+ recomendado)
- Antigravity 2.0

### Instalación (1 Comando)

#### Windows

**(PowerShell)**
```powershell
git clone --depth 1 https://github.com/ZeroCool22/AG-2.0-Limits-Monitor.git "$env:USERPROFILE\.gemini\config\plugins\antigravity-limits-monitor"
```

**(CMD)**
```cmd
git clone --depth 1 https://github.com/ZeroCool22/AG-2.0-Limits-Monitor.git "%USERPROFILE%\.gemini\config\plugins\antigravity-limits-monitor"
```

#### Linux / macOS
```bash
git clone --depth 1 https://github.com/ZeroCool22/AG-2.0-Limits-Monitor.git ~/.gemini/config/plugins/antigravity-limits-monitor
```

Reiniciá **Antigravity 2.0** después de instalarlo para que aparezca en el menú.

### Uso

- **Panel lateral**: Tocá **`+`** en el Auxiliary Pane derecho → **`Plugins`** → **`Limits Monitor`**.
- **Pantalla completa**: Tocá **`Limits Monitor`** en el sidebar izquierdo.

### Desarrollo (Opcional)

```bash
pnpm install
pnpm run typecheck
pnpm run build
```
