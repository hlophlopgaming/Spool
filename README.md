# Spool 5

Автономный редактор 2D-анимации с инструментами для послойной сборки персонажа, риггинга, ключевых кадров и экспорта в Godot и Blender.

Скачайте репозиторий и откройте **Spool.html** в браузере. Сервер не нужен. Загрузите PNG-слои или откройте встроенный пример. В режиме «Сборка» разместите части персонажа и настройте крепления. В режиме «Анимация» задайте начальную позу, переместитесь по шкале времени и измените позу. Сохраните проект в формате `.spool`.

## Командная строка

Для CLI нужен Node.js 18 или новее. Команды выполняются из корня репозитория.

```bash
node spool.mjs doctor
node spool.mjs init --preset klepa --out character.spool
node spool.mjs inspect character.spool
node spool.mjs pose character.spool --clip walk --frame 5
node spool.mjs render character.spool --clip all --format godot --out rig
node spool.mjs render character.spool --clip all --format blender --out scene
```

Команда `node spool.mjs --help` показывает остальные операции. В папке examples лежат проекты для проверки рига и анимации.

## Разработка

Исходники находятся в [source](source). Обычная сборка использует встроенный набор иконок Lucide и не требует установки пакетов. Она перезаписывает Spool.html и spool.mjs.

```bash
node source/build.cjs
node checks/agent.mjs
node checks/timeline.mjs
```
