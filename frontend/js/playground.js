// Coding Playground Page
const playgroundPage = {
  currentLanguage: 'python',

  async render() {
    const container = document.getElementById('app');
    container.innerHTML = `
    <div class="flex flex-col h-[calc(100vh-4rem)]">
      <!-- Toolbar -->
      <div class="flex items-center justify-between px-4 py-2 border-b border-white/5 bg-surface-100">
        <div class="flex items-center gap-3">
          <h2 class="font-bold text-sm">🎮 Coding Playground</h2>
          <select id="pg-language" class="form-input py-1.5 px-3 text-sm w-36" onchange="playgroundPage.changeLanguage(this.value)">
            <option value="python">🐍 Python</option>
            <option value="javascript">🟨 JavaScript</option>
            <option value="java">☕ Java</option>
            <option value="cpp">⚡ C++</option>
          </select>
        </div>
        <div class="flex items-center gap-2">
          <button onclick="playgroundPage.clearEditor()" class="btn-secondary text-sm">🗑️ Clear</button>
          <button onclick="playgroundPage.runCode()" id="pg-run-btn" class="btn-primary text-sm">▶️ Run Code</button>
        </div>
      </div>

      <div class="flex flex-1 min-h-0">
        <!-- Editor -->
        <div class="w-1/2 border-r border-white/5">
          <div id="playground-editor" class="h-full"></div>
        </div>

        <!-- Output & Input -->
        <div class="w-1/2 flex flex-col">
          <div class="p-3 border-b border-white/5 bg-surface-100">
            <label class="text-xs text-gray-400">Standard Input (stdin)</label>
            <textarea id="pg-stdin" class="form-input mt-1 text-sm font-mono h-16 resize-none" placeholder="Enter input here..."></textarea>
          </div>
          <div class="flex-1 p-4 overflow-y-auto">
            <div class="flex items-center justify-between mb-2">
              <span class="text-xs text-gray-400 font-semibold uppercase">Output</span>
              <span id="pg-status" class="text-xs text-gray-500"></span>
            </div>
            <div id="pg-output" class="console-output min-h-[200px]">Ready to run your code! 🚀</div>
          </div>
        </div>
      </div>
    </div>`;

    const defaultCode = {
      python: '# Welcome to LeetMax Playground! 🎮\n# Write any code and click Run\n\nprint("Hello, World!")\n\n# Try reading input:\n# name = input()\n# print(f"Hello, {name}!")\n',
      javascript: '// Welcome to LeetMax Playground! 🎮\nconsole.log("Hello, World!");\n',
      java: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, World!");\n    }\n}\n',
      cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello, World!" << endl;\n    return 0;\n}\n'
    };

    await editorModule.createEditor('playground-editor', {
      value: defaultCode.python,
      language: 'python'
    });
  },

  changeLanguage(lang) {
    this.currentLanguage = lang;
    editorModule.setLanguage('playground-editor', lang);
    const defaults = {
      python: 'print("Hello, World!")\n',
      javascript: 'console.log("Hello, World!");\n',
      java: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, World!");\n    }\n}\n',
      cpp: '#include <iostream>\nusing namespace std;\nint main() {\n    cout << "Hello, World!" << endl;\n    return 0;\n}\n'
    };
    if (editorModule.getValue('playground-editor').trim().length < 5) {
      editorModule.setValue('playground-editor', defaults[lang] || '');
    }
  },

  clearEditor() {
    editorModule.setValue('playground-editor', '');
  },

  async runCode() {
    if (!auth.requireAuth()) return;
    const runBtn = document.getElementById('pg-run-btn');
    runBtn.innerHTML = '<span class="spinner inline-block"></span> Running...';
    runBtn.disabled = true;

    const code = editorModule.getValue('playground-editor');
    const stdin = document.getElementById('pg-stdin').value;

    try {
      const result = await api.post('/submissions/run', { code, language: this.currentLanguage, stdin });
      const outputEl = document.getElementById('pg-output');
      const statusEl = document.getElementById('pg-status');
      
      if (result.stderr || result.compile_output) {
        outputEl.innerHTML = `<span class="error">${solvePage.escapeHtml(result.compile_output || result.stderr)}</span>`;
      } else {
        outputEl.innerHTML = `<span class="success">${solvePage.escapeHtml(result.stdout || '(no output)')}</span>`;
      }
      statusEl.textContent = `${result.status} | ${result.time}s | ${result.memory}KB`;
    } catch (err) {
      document.getElementById('pg-output').innerHTML = `<span class="error">${err.message}</span>`;
    } finally {
      runBtn.innerHTML = '▶️ Run Code';
      runBtn.disabled = false;
    }
  }
};
