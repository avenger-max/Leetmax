// Monaco Editor Module
const editorModule = {
  instances: {},
  monacoLoaded: false,

  async waitForMonaco() {
    if (this.monacoLoaded) return;
    return new Promise((resolve) => {
      if (typeof monaco !== 'undefined') {
        this.monacoLoaded = true;
        resolve();
        return;
      }
      require(['vs/editor/editor.main'], () => {
        this.monacoLoaded = true;
        this.defineThemes();
        resolve();
      });
    });
  },

  defineThemes() {
    monaco.editor.defineTheme('leetmax-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '6a9955' },
        { token: 'keyword', foreground: 'c586c0' },
        { token: 'string', foreground: 'ce9178' },
        { token: 'number', foreground: 'b5cea8' },
        { token: 'type', foreground: '4ec9b0' },
      ],
      colors: {
        'editor.background': '#0d1117',
        'editor.foreground': '#c9d1d9',
        'editor.lineHighlightBackground': '#161b22',
        'editor.selectionBackground': '#264f78',
        'editorCursor.foreground': '#6366f1',
        'editor.inactiveSelectionBackground': '#1c3050',
      }
    });

    monaco.editor.defineTheme('leetmax-neon', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '4a7a4a' },
        { token: 'keyword', foreground: '39ff14' },
        { token: 'string', foreground: '00f0ff' },
        { token: 'number', foreground: 'ff00ff' },
      ],
      colors: {
        'editor.background': '#0a0a0a',
        'editor.foreground': '#39ff14',
        'editorCursor.foreground': '#39ff14',
      }
    });

    monaco.editor.defineTheme('leetmax-matrix', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: '', foreground: '00ff00' },
        { token: 'comment', foreground: '008800' },
        { token: 'keyword', foreground: '00ff00' },
        { token: 'string', foreground: '88ff88' },
      ],
      colors: {
        'editor.background': '#000000',
        'editor.foreground': '#00ff00',
        'editorCursor.foreground': '#00ff00',
      }
    });
  },

  getMonacoLang(lang) {
    const map = { 'python': 'python', 'java': 'java', 'cpp': 'cpp', 'javascript': 'javascript' };
    return map[lang] || 'python';
  },

  getEditorTheme() {
    const theme = document.documentElement.getAttribute('data-theme') || 'dark';
    const themeMap = { 'dark': 'leetmax-dark', 'neon': 'leetmax-neon', 'matrix': 'leetmax-matrix', 'light': 'vs', 'vscode': 'vs-dark' };
    return themeMap[theme] || 'leetmax-dark';
  },

  async createEditor(containerId, options = {}) {
    await this.waitForMonaco();
    
    const container = document.getElementById(containerId);
    if (!container) return null;

    // Dispose existing instance
    if (this.instances[containerId]) {
      this.instances[containerId].dispose();
    }

    const editor = monaco.editor.create(container, {
      value: options.value || '# Write your code here\n',
      language: this.getMonacoLang(options.language || 'python'),
      theme: this.getEditorTheme(),
      fontSize: 14,
      fontFamily: "'JetBrains Mono', 'Cascadia Code', 'Fira Code', monospace",
      fontLigatures: true,
      minimap: { enabled: options.minimap !== false },
      automaticLayout: true,
      scrollBeyondLastLine: false,
      padding: { top: 12, bottom: 12 },
      lineNumbers: 'on',
      glyphMargin: false,
      folding: true,
      bracketPairColorization: { enabled: true },
      suggest: { showMethods: true, showFunctions: true, showVariables: true, showWords: true },
      tabSize: 4,
      insertSpaces: true,
      wordWrap: 'on',
      renderLineHighlight: 'all',
      cursorBlinking: 'smooth',
      cursorSmoothCaretAnimation: 'on',
      smoothScrolling: true,
      readOnly: options.readOnly || false,
      ...options.monacoOptions
    });

    this.instances[containerId] = editor;
    return editor;
  },

  setLanguage(containerId, language) {
    const editor = this.instances[containerId];
    if (editor) {
      monaco.editor.setModelLanguage(editor.getModel(), this.getMonacoLang(language));
    }
  },

  setValue(containerId, value) {
    const editor = this.instances[containerId];
    if (editor) editor.setValue(value);
  },

  getValue(containerId) {
    const editor = this.instances[containerId];
    return editor ? editor.getValue() : '';
  },

  updateTheme() {
    const theme = this.getEditorTheme();
    monaco.editor.setTheme(theme);
  },

  dispose(containerId) {
    if (this.instances[containerId]) {
      this.instances[containerId].dispose();
      delete this.instances[containerId];
    }
  },

  disposeAll() {
    Object.keys(this.instances).forEach(id => this.dispose(id));
  }
};
