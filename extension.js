const vscode = require('vscode');
const path   = require('path');
const fs     = require('fs');

const SELECTOR = [
  { scheme: 'file', language: 'lsdyna' },
  { scheme: 'file', pattern: '**/*.{k,key,inc,dyn}' },
];

function parseIncludePaths(docText, docDir) {
  const paths = [docDir];

  const lines = docText.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const kw = lines[i].trim().toUpperCase().replace(/\s+/g, '');
    const isRelative = kw === '*INCLUDE_PATH_RELATIVE';
    const isAbsKw    = kw === '*INCLUDE_PATH';
    if (!isRelative && !isAbsKw) continue;

    for (let j = i + 1; j < lines.length; j++) {
      const val = lines[j].trim();
      if (!val || val.startsWith('$')) continue;
      if (val.startsWith('*')) break;
      const resolved = (isAbsKw && path.isAbsolute(val))
        ? val
        : path.resolve(docDir, val);
      if (!paths.includes(resolved)) paths.push(resolved);
      i = j;
      break;
    }
  }
  return paths;
}

function resolveInclude(filename, searchPaths) {
  for (const dir of searchPaths) {
    const full = path.resolve(dir, filename);
    if (fs.existsSync(full)) return full;
  }
  return null;
}

// 返回所有能找到该文件名的路径列表
function resolveAllMatches(filename, searchPaths) {
  return searchPaths
    .map(dir => path.resolve(dir, filename))
    .filter(full => fs.existsSync(full));
}

function isIncludeDataLine(lines, lineIdx) {
  for (let i = lineIdx - 1; i >= 0; i--) {
    const t = lines[i].trim();
    if (!t || t.startsWith('$')) continue;
    if (t.startsWith('*')) return /^\*INCLUDE(?:_TRANSFORM)?\s*$/i.test(t);
    break;
  }
  return false;
}

function getIncludeAtCursor(editor) {
  if (!editor) return null;
  const doc     = editor.document;
  const pos     = editor.selection.active;
  const lines   = doc.getText().split(/\r?\n/);
  const trimmed = (lines[pos.line] || '').trim();
  if (!trimmed || trimmed.startsWith('$') || trimmed.startsWith('*')) return null;
  if (!isIncludeDataLine(lines, pos.line)) return null;

  const docDir = path.dirname(doc.fileName);
  const searchPaths = parseIncludePaths(doc.getText(), docDir);
  return resolveInclude(trimmed, searchPaths);
}

function activate(ctx) {
  // Ctrl+点击 / F12 跳转（无下划线，无右键副作用）
  ctx.subscriptions.push(
    vscode.languages.registerDefinitionProvider(SELECTOR, {
      provideDefinition(doc, pos) {
        const docDir  = path.dirname(doc.fileName);
        const lines   = doc.getText().split(/\r?\n/);
        const trimmed = (lines[pos.line] || '').trim();
        if (!trimmed || trimmed.startsWith('$') || trimmed.startsWith('*')) return null;
        if (!isIncludeDataLine(lines, pos.line)) return null;

        const searchPaths = parseIncludePaths(doc.getText(), docDir);
        const fullPath    = resolveInclude(trimmed, searchPaths);
        if (!fullPath) return null;
        return new vscode.Location(vscode.Uri.file(fullPath), new vscode.Position(0, 0));
      }
    })
  );

  // 悬停提示
  ctx.subscriptions.push(
    vscode.languages.registerHoverProvider(SELECTOR, {
      provideHover(doc, pos) {
        const docDir  = path.dirname(doc.fileName);
        const lines   = doc.getText().split(/\r?\n/);
        const trimmed = (lines[pos.line] || '').trim();
        if (!trimmed || trimmed.startsWith('$') || trimmed.startsWith('*')) return null;
        if (!isIncludeDataLine(lines, pos.line)) return null;

        const searchPaths = parseIncludePaths(doc.getText(), docDir);
        const fullPath    = resolveInclude(trimmed, searchPaths);
        if (!fullPath) return null;

        const allMatches = resolveAllMatches(trimmed, searchPaths);
        const dupWarning = allMatches.length > 1
          ? `\n\n⚠️ **同名文件存在于多个路径，实际加载第一个：**\n`
            + allMatches.map((p, i) => `${i === 0 ? '- ✅' : '- ⬜'} \`${p}\``).join('\n')
          : '';

        return new vscode.Hover(
            new vscode.MarkdownString(`**LS-DYNA Include**\n\n\`${fullPath}\`${dupWarning}`)
          );
      }
    })
  );

  // 右键菜单：在资源管理器中显示
  ctx.subscriptions.push(
    vscode.commands.registerCommand('lsdyna.revealInclude', () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) return;

      const includePath = getIncludeAtCursor(editor);
      const targetPath  = includePath || editor.document.fileName;

      vscode.commands.executeCommand(
        'revealFileInOS',
        vscode.Uri.file(targetPath)
      );
    })
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
