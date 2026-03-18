// Algorithm Visualization Page
const visualizationPage = {
  animationId: null,

  async render() {
    const container = document.getElementById('app');
    container.innerHTML = `
    <div class="max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 animate-fade-in">
      <h1 class="text-2xl font-bold mb-1">📊 Algorithm Visualizer</h1>
      <p class="text-gray-400 text-sm mb-6">Watch algorithms come to life with step-by-step animations</p>

      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <button onclick="visualizationPage.loadViz('bubble')" class="card card-glow text-center p-4 hover:scale-105 transition-transform">
          <span class="text-2xl block mb-1">🔵</span><span class="text-sm font-medium">Bubble Sort</span>
        </button>
        <button onclick="visualizationPage.loadViz('selection')" class="card card-glow text-center p-4 hover:scale-105 transition-transform">
          <span class="text-2xl block mb-1">🟢</span><span class="text-sm font-medium">Selection Sort</span>
        </button>
        <button onclick="visualizationPage.loadViz('insertion')" class="card card-glow text-center p-4 hover:scale-105 transition-transform">
          <span class="text-2xl block mb-1">🟡</span><span class="text-sm font-medium">Insertion Sort</span>
        </button>
        <button onclick="visualizationPage.loadViz('merge')" class="card card-glow text-center p-4 hover:scale-105 transition-transform">
          <span class="text-2xl block mb-1">🔴</span><span class="text-sm font-medium">Merge Sort</span>
        </button>
      </div>

      <div class="card p-0 overflow-hidden">
        <div class="flex items-center justify-between p-4 border-b border-white/5">
          <div class="flex items-center gap-4">
            <span id="viz-title" class="font-bold">Select an algorithm</span>
            <span id="viz-step" class="text-xs text-gray-400"></span>
          </div>
          <div class="flex items-center gap-2">
            <label class="text-xs text-gray-400">Speed:</label>
            <input type="range" id="viz-speed" min="50" max="1000" value="300" class="w-24">
            <button onclick="visualizationPage.reset()" class="btn-secondary text-xs">🔄 Reset</button>
            <button onclick="visualizationPage.startAnimation()" id="viz-play-btn" class="btn-primary text-xs">▶️ Play</button>
          </div>
        </div>
        <canvas id="viz-canvas" class="w-full" height="350" style="background:#0d1117"></canvas>
      </div>

      <div id="viz-log" class="card mt-4 max-h-40 overflow-y-auto text-sm font-mono text-gray-400"></div>
    </div>`;
  },

  array: [],
  comparing: [-1, -1],
  sorted: new Set(),
  algorithm: '',
  steps: [],
  currentStep: 0,
  playing: false,

  loadViz(algo) {
    this.algorithm = algo;
    this.array = Array.from({length: 20}, () => Math.floor(Math.random() * 90) + 10);
    this.comparing = [-1, -1];
    this.sorted = new Set();
    this.steps = [];
    this.currentStep = 0;
    this.playing = false;

    const names = { bubble: 'Bubble Sort', selection: 'Selection Sort', insertion: 'Insertion Sort', merge: 'Merge Sort' };
    document.getElementById('viz-title').textContent = names[algo] || algo;
    document.getElementById('viz-log').innerHTML = '';

    this.generateSteps();
    this.drawArray();
  },

  generateSteps() {
    const arr = [...this.array];
    this.steps = [];

    if (this.algorithm === 'bubble') {
      for (let i = 0; i < arr.length; i++) {
        for (let j = 0; j < arr.length - i - 1; j++) {
          this.steps.push({ type: 'compare', i: j, j: j+1, arr: [...arr] });
          if (arr[j] > arr[j+1]) {
            [arr[j], arr[j+1]] = [arr[j+1], arr[j]];
            this.steps.push({ type: 'swap', i: j, j: j+1, arr: [...arr] });
          }
        }
        this.steps.push({ type: 'sorted', idx: arr.length - 1 - i, arr: [...arr] });
      }
    } else if (this.algorithm === 'selection') {
      for (let i = 0; i < arr.length; i++) {
        let minIdx = i;
        for (let j = i + 1; j < arr.length; j++) {
          this.steps.push({ type: 'compare', i: minIdx, j, arr: [...arr] });
          if (arr[j] < arr[minIdx]) minIdx = j;
        }
        if (minIdx !== i) {
          [arr[i], arr[minIdx]] = [arr[minIdx], arr[i]];
          this.steps.push({ type: 'swap', i, j: minIdx, arr: [...arr] });
        }
        this.steps.push({ type: 'sorted', idx: i, arr: [...arr] });
      }
    } else if (this.algorithm === 'insertion') {
      this.steps.push({ type: 'sorted', idx: 0, arr: [...arr] });
      for (let i = 1; i < arr.length; i++) {
        let j = i;
        while (j > 0 && arr[j] < arr[j-1]) {
          this.steps.push({ type: 'compare', i: j-1, j, arr: [...arr] });
          [arr[j], arr[j-1]] = [arr[j-1], arr[j]];
          this.steps.push({ type: 'swap', i: j-1, j, arr: [...arr] });
          j--;
        }
        this.steps.push({ type: 'sorted', idx: i, arr: [...arr] });
      }
    } else if (this.algorithm === 'merge') {
      const mergeSort = (arr, left, right) => {
        if (left >= right) return;
        const mid = Math.floor((left + right) / 2);
        mergeSort(arr, left, mid);
        mergeSort(arr, mid + 1, right);
        merge(arr, left, mid, right);
      };
      const merge = (arr, l, m, r) => {
        const temp = arr.slice(l, r + 1);
        let i = 0, j = m - l + 1, k = l;
        while (i <= m - l && j <= r - l) {
          this.steps.push({ type: 'compare', i: l + i, j: l + j, arr: [...arr] });
          if (temp[i] <= temp[j]) { arr[k] = temp[i]; i++; }
          else { arr[k] = temp[j]; j++; }
          this.steps.push({ type: 'swap', i: k, j: k, arr: [...arr] });
          k++;
        }
        while (i <= m - l) { arr[k] = temp[i]; i++; k++; this.steps.push({ type: 'swap', i: k-1, j: k-1, arr: [...arr] }); }
        while (j <= r - l) { arr[k] = temp[j]; j++; k++; this.steps.push({ type: 'swap', i: k-1, j: k-1, arr: [...arr] }); }
      };
      mergeSort(arr, 0, arr.length - 1);
      for (let i = 0; i < arr.length; i++) this.steps.push({ type: 'sorted', idx: i, arr: [...arr] });
    }

    this.steps.push({ type: 'done', arr: [...arr] });
  },

  drawArray() {
    const canvas = document.getElementById('viz-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = canvas.offsetWidth;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const barWidth = (w - 40) / this.array.length;
    const maxVal = Math.max(...this.array);

    this.array.forEach((val, i) => {
      const barHeight = (val / maxVal) * (h - 40);
      const x = 20 + i * barWidth;
      const y = h - 20 - barHeight;

      let color = '#6366f1';
      if (this.sorted.has(i)) color = '#10b981';
      if (i === this.comparing[0]) color = '#f59e0b';
      if (i === this.comparing[1]) color = '#ef4444';

      ctx.fillStyle = color;
      ctx.fillRect(x + 1, y, barWidth - 2, barHeight);

      if (barWidth > 20) {
        ctx.fillStyle = '#fff';
        ctx.font = '10px Inter';
        ctx.textAlign = 'center';
        ctx.fillText(val, x + barWidth / 2, y - 4);
      }
    });
  },

  async startAnimation() {
    if (this.playing) {
      this.playing = false;
      document.getElementById('viz-play-btn').textContent = '▶️ Play';
      return;
    }

    this.playing = true;
    document.getElementById('viz-play-btn').textContent = '⏸️ Pause';

    while (this.currentStep < this.steps.length && this.playing) {
      const step = this.steps[this.currentStep];
      this.array = [...step.arr];
      
      if (step.type === 'compare') {
        this.comparing = [step.i, step.j];
        this.log(`Comparing index ${step.i} (${step.arr[step.i]}) and ${step.j} (${step.arr[step.j]})`);
      } else if (step.type === 'swap') {
        this.comparing = [step.i, step.j];
        this.log(`Swapped index ${step.i} ↔ ${step.j}`);
      } else if (step.type === 'sorted') {
        this.sorted.add(step.idx);
        this.comparing = [-1, -1];
      } else if (step.type === 'done') {
        this.comparing = [-1, -1];
        this.log('✅ Sorting complete!');
      }

      this.drawArray();
      document.getElementById('viz-step').textContent = `Step ${this.currentStep + 1}/${this.steps.length}`;
      
      const speed = 1050 - document.getElementById('viz-speed').value;
      await new Promise(r => setTimeout(r, speed));
      this.currentStep++;
    }

    this.playing = false;
    document.getElementById('viz-play-btn').textContent = '▶️ Play';
  },

  reset() {
    this.playing = false;
    this.loadViz(this.algorithm || 'bubble');
  },

  log(msg) {
    const logEl = document.getElementById('viz-log');
    if (logEl) {
      logEl.innerHTML += `<div class="py-0.5">${msg}</div>`;
      logEl.scrollTop = logEl.scrollHeight;
    }
  }
};
