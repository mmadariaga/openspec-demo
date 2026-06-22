---
marp: true
theme: default
style: |
  section {
    font-size: 26px;
  }
  h1 {
    font-size: 44px;
  }
  h2 {
    font-size: 32px;
  }
  h3 {
    font-size: 28px;
  }
  code {
    font-size: 22px;
  }
  pre {
    font-size: 20px;
  }
---

# OpenSpec

### Spec-driven development para AI coding assistants

**Charla técnica interna · Plain Concepts**

---

## Temas a tratar

1. ¿Qué es OpenSpec?
2. El problema
3. La Filosofía
4. Workflow
5. Specs
6. Mola porque...
7. Alternativas
8. Cuándo usarlo
9. Quick start e ideas para jugar
10. Demo

---

## ¿Qué es OpenSpec?

Un **framework ligero de spec-driven development** para AI coding assistants · 55.5k ⭐ en GitHub · MIT.

- Capa de planificación **vendor-agnostic**
- Funciona con **25+ coding assistants**: Claude Code, Cursor, Codex, Copilot, OpenCode, Windsurf, Gemini CLI…
- Las specs viven **en tu repo**, junto al código
- **Sin API keys, sin MCP, sin lock-in** — un único CLI + slash commands por asistente
- 99.2% TypeScript · 602 commits · 38 releases

---

## El problema

Los coding assistants son potentes pero **impredecibles** cuando los requisitos viven solo en el chat.

- El contexto se pierde entre sesiones
- El mismo prompt genera código distinto cada vez
- Nadie sabe qué se supone que tiene que hacer el programa
- Los nuevos miembros del equipo tardan en entender features existentes

> "No le pedirías a un arquitecto que construya una casa sin planos. Misma idea aquí."

---

## Filosofía

```
→ fluid, not rigid
→ iterative, not waterfall
→ easy, not complex
→ built for brownfield, not just greenfield
→ scalable from personal projects to enterprises
```

- **Ligero** — mínima ceremonia, máximo building
- **Brownfield-first** — la mayoría de herramientas asumen greenfield; OpenSpec nace para codebases maduros
- **Specs vivas** — la documentación de requisitos sobrevive al planning y se commitea con el código

---

## Workflow

```text
You: /opsx:propose add-dark-mode
AI:  Created openspec/changes/add-dark-mode/
     ✓ proposal.md  ← qué y por qué
     ✓ specs/       ← requirements y scenarios
     ✓ design.md    ← decisiones técnicas
     ✓ tasks.md     ← checklist de implementación
     Ready for implementation!

You: /opsx:apply
AI:  Implementing tasks...
     ✓ 1.1 Add theme context provider
     ✓ 1.2 Create toggle component
     ✓ 2.1 Add CSS variables
     All tasks complete!

You: /opsx:archive
AI:  Archived to openspec/changes/archive/2025-01-23-add-dark-mode/
     Specs updated. Ready for the next feature.
```

Workflow extendido opcional: `opsx:new`, `opsx:continue`, `opsx:ff`, `opsx:verify`, `opsx:bulk-archive`, `opsx:onboard`...

---

## Estructura de carpeta

Cada **change** vive en su propia carpeta con **4 artefactos**:

```
openspec/changes/add-dark-mode/
├── proposal.md   ← por qué
├── design.md     ← decisiones técnicas
├── tasks.md      ← checklist de implementación
└── specs/        ← deltas de requirements
    └── auth-session/spec.md
```

---

## Specs: estructura

Las specs se organizan por **capacidad** / **funcionalidad** del sistema.

```markdown
# auth-session Specification

## Purpose
Manage user session lifecycle including creation,
validation, and expiration.

## Requirements

### Requirement: Session expiration
The system SHALL expire sessions after a configured duration.

#### Scenario: Default session timeout
- GIVEN a user has authenticated
- WHEN 24 hours pass without activity
- THEN invalidate the session token
- AND require re-authentication
```

Gherkin-ish, pero **legible por humanos y por IAs**.

---

## Specs: deltas

Cuando propones un cambio, OpenSpec genera un **diff de requirements**:

```diff
### Requirement: Session expiration
- The system SHALL expire sessions after a configured duration.
+ The system SHALL support configurable session expiration periods.

  #### Scenario: Default session timeout
- GIVEN a user has authenticated
- WHEN 24 hours pass without activity
+ WHEN 24 hours pass without "Remember me"
  THEN invalidate the session token
+
+ #### Scenario: Extended session with remember me
+ GIVEN user checks "Remember me" at login
+ WHEN 30 days have passed
+ THEN invalidate the session token
+ AND clear the persistent cookie
```

Revisas **intención**, no solo código.

---

## Mola porque...

- **Specs antes que código** — humano e IA alinean en specs antes de escribir una línea
- **Specs vivas en el repo** — documentación que sobrevive al planning, se commitea, se revisa en PR
- **Tool-agnostic** — cambias de Claude Code a Cursor sin perder contexto
- **Ligero** — sin phase gates rígidos, salvo que tú quieras. Editas cualquier artefacto en cualquier momento
- **Brownfield-friendly** — empiezas sin specs y las vas creando según las necesitas
- **Open source** — MIT

---

## Pero no es magia

- **Depende del modelo** — funciona mejor con modelos de alta capacidad de razonamiento (Codex 5.5, Opus 4.7). Con modelos flojos, el planning se vuelve insustancial
- **Higiene de contexto recomendada** — ventana sucia = specs inconsistentes; hay que limpiar el contexto antes de empezar
- Si no lees las specs y no las cuestionas, pierde valor
- Si haces cambios piratas sin actualizar specs, pierde valor

---

## Alternativas

**vs. [Spec Kit](https://github.com/github/spec-kit) (GitHub)** — Minucioso pero *heavyweight*. Phase gates rígidos, mucho Markdown, setup en Python. OpenSpec es más ligero e iterativo.

**vs. [Kiro](https://kiro.dev) (AWS)** — Potente pero te quedas *casado con su IDE* y limitado a modelos Claude. OpenSpec funciona con las herramientas que ya usas.

**vs. plan mode de tu agente** — Plan mode vale para una sesión. OpenSpec vale para planes que se extienden entre sesiones y quieres compartir con el equipo.

**vs. nada** — AI sin specs = prompts vagos y resultados más impredecibles. OpenSpec aporta predictibilidad sin la ceremonia.

---

## ✅ Cuándo usaría yo OpenSpec

- Codebase maduro donde cuesta entender qué hace cada feature
- Equipos donde junior tarda semanas en onboard
- Refactors grandes donde necesitas alinear intención antes de tocar nada
- Quieres que las PRs incluyan **el por qué**, no solo el diff
- Cambios que cruzan varias sesiones / varios humanos

---

## ⚠️ Cuándo no usaría yo OpenSpec

- Scripts one-shot o tareas mecánicas
- Prototipos de 1 día que se van a tirar
- Equipos que no van a leer specs — el proceso se convierte en overhead puro
- Si ya tienes una source of truth **mantenida** (Jira con ACs vivos + tests E2E con BDD, p.ej.) — duplicarla en `openspec/specs/` es overhead

---

## Quick start

```bash
# Requiere Node.js 20.19.0+
npm install -g @fission-ai/openspec@latest

cd tu-proyecto
openspec init

# Ahora toca el prompt al agente
/opsx:propose "lo que quieras construir"
```

**Workflow extendido** (con `opsx:new`, `opsx:continue`, `opsx:ff`, `opsx:verify`, `opsx:bulk-archive`, `opsx:onboard`):

```bash
openspec config profile   # seleccionar
openspec update           # aplicar
```

También funciona con pnpm, yarn, bun y nix.

---

## Ideas para jugar

1. `openspec init` en un side-project
2. Aplicarlo a un cambio real
3. (Opcional) Añadir specs a una feature legacy para entender su intención
4. (Opcional) Probar en un PR real: que el reviewer pida cambios sobre el spec, no sobre el código

---

## Demo
