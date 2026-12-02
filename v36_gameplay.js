// Five stops share the normal world interaction, puzzle modal, journal and checkpoint.
const V36Investigation = (() => {
  const steps = [
    { route: 'visitor_log', label: 'Đọc sổ khách', objective: 'Đọc sổ tại Nhà tiếp khách ở Cổng Nam.' },
    { route: 'signal_sequence', label: 'Mở bảng phát tín hiệu', objective: 'Đến Trạm tín hiệu ở phía bắc sân vận động.' },
    { route: 'lake_observation', label: 'Căn máy quan sát', objective: 'Căn máy tại Nhà quan sát trên đường dạo Đông Bắc.' },
    { route: 'maintenance_log', label: 'Kiểm tra tủ bảo trì', objective: 'Mở ngăn bản in ở xưởng phía sau Trạm bơm Đông Bắc.' },
    { route: 'archive_receipt', label: 'Đối chiếu biên bản giao ca', objective: 'Mang bản in về Kho hồ sơ giao ca ở Cổng Nam.' }
  ];
  const signals = [
    { name: 'Tam giác đỏ', symbol: '▲' },
    { name: 'Tròn vàng', symbol: '●' },
    { name: 'Vuông xanh lá', symbol: '■' },
    { name: 'Thoi xanh lam', symbol: '◆' }
  ];
  const sequence = [1, 3, 0];
  const sites = ['Bến đá', 'Trạm bơm', 'Cầu gỗ', 'Vườn liễu'];
  const filters = ['Hổ phách', 'Lam', 'Trong'];
  const relayMasks = [3, 6, 2];
  const visitorClue = 'Sổ ghi thứ tự gọi ca: Tròn vàng → Thoi xanh lam → Tam giác đỏ.';
  const signalClue = 'Điểm quan sát đêm nay: Cầu gỗ. Dùng bộ lọc lam để đọc dấu phản quang.';
  const lakeClue = 'Dấu phản quang chỉ bản in gốc ở xưởng sau trạm bơm. Bật sáng cả ba đèn kiểm tra, hoặc mở ngăn kỹ thuật bằng Bộ dụng cụ sửa chữa.';
  const archiveClue = 'Biên bản Hồ số 07 xác nhận bản ghi gốc đã được chuyển từ trạm bơm trước khi niêm phong.';
  const fresh = () => ({ stage: 0, signal: [], sight: 0, filter: 0, relays: 0, workshopMethod: null });
  let state = fresh();

  function restore(saved) {
    state = fresh();
    if (!saved || !Number.isInteger(saved.stage) || saved.stage < 0 || saved.stage > steps.length) return;
    state.stage = saved.stage;
    const validIndex = (value, max) => Number.isInteger(value) && value >= 0 && value < max;
    if (saved.stage === 1 && Array.isArray(saved.signal) && saved.signal.length < sequence.length &&
        [...saved.signal].every((i, index) => i === sequence[index])) state.signal = [...saved.signal];
    if (validIndex(saved.sight, sites.length)) state.sight = saved.sight;
    if (validIndex(saved.filter, filters.length)) state.filter = saved.filter;
    if (validIndex(saved.relays, 8)) state.relays = saved.relays;
    if (saved.stage >= 4 && ['toolkit', 'relays'].includes(saved.workshopMethod)) state.workshopMethod = saved.workshopMethod;
  }

  function show(title, description, controls = [], feedback = '') {
    if (!GameState.inModal && window.resetAllTouchAndKeyInputs) window.resetAllTouchAndKeyInputs();
    GameState.inModal = true;
    const modal = document.getElementById('puzzle-modal');
    document.getElementById('pz-badge').textContent = 'HỒ SƠ CA ĐÊM';
    document.getElementById('pz-title').textContent = title;
    document.getElementById('pz-desc').textContent = description;
    document.getElementById('pz-feedback').textContent = feedback;
    const group = document.getElementById('pz-body');
    group.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = 'grid grid-cols-1 sm:grid-cols-2 gap-2';
    controls.forEach(({ id, label, action }) => {
      const button = document.createElement('button');
      button.id = 'v36-' + id;
      button.type = 'button';
      button.className = 'min-h-[44px] rounded-xl border border-slate-600 bg-slate-800 px-3 py-2 text-left text-sm font-semibold text-slate-100 hover:bg-slate-700 focus:ring-2 focus:ring-amber-300';
      button.textContent = label;
      button.addEventListener('click', action);
      grid.appendChild(button);
    });
    group.appendChild(grid);
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  function advance(title, clue) {
    state.stage++;
    SaveManager.saveCheckpoint();
    const next = steps[state.stage];
    show(title, clue, [], next ? next.objective : 'Đã lưu Biên bản Hồ số 07 và nhận một Pin Kiềm.');
  }

  function readVisitor() {
    advance('Sổ khách Cổng Nam', visitorClue);
  }

  function signalPanel(feedback) {
    show('Bảng phát tín hiệu', visitorClue, signals.map((signal, index) => ({
      id: 'signal-' + index, label: signal.symbol + ' ' + signal.name,
      action: () => {
        if (state.stage !== 1) return;
        if (index !== sequence[state.signal.length]) {
          state.signal = [];
          SaveManager.saveCheckpoint();
          signalPanel('Sai nhịp. Bảng đã xóa dãy vừa nhập.');
        } else {
          state.signal.push(index);
          if (state.signal.length === sequence.length) {
            state.signal = [];
            advance('Đã nhận tín hiệu', signalClue);
          } else {
            SaveManager.saveCheckpoint();
            signalPanel();
          }
        }
      }
    })), feedback || 'Đã nhập ' + state.signal.length + '/3 tín hiệu.');
  }

  function opticsPanel(feedback) {
    const adjust = (key, count) => {
      if (state.stage !== 2) return;
      state[key] = (state[key] + 1) % count;
      SaveManager.saveCheckpoint();
      opticsPanel();
    };
    show('Máy quan sát ven hồ', signalClue, [
      { id: 'sight', label: 'Hướng ngắm · ' + sites[state.sight], action: () => adjust('sight', sites.length) },
      { id: 'filter', label: 'Bộ lọc · ' + filters[state.filter], action: () => adjust('filter', filters.length) },
      { id: 'read', label: 'Đọc dấu phản quang', action: () => {
        if (state.stage !== 2) return;
        if (state.sight === 2 && state.filter === 1) advance('Đã đọc dấu phản quang', lakeClue);
        else opticsPanel('Chưa thấy dấu. Hãy kiểm tra cả hướng ngắm và bộ lọc.');
      } }
    ], feedback);
  }

  function workshopPanel(building) {
    const names = ['A · Đảo đèn 1 và 2', 'B · Đảo đèn 2 và 3', 'C · Đảo riêng đèn 2'];
    const finish = method => {
      if (state.stage !== 3) return;
      if (method === 'toolkit') {
        if (V34Upgrade.state.extraItems.REPAIR_TOOLKIT <= 0) return;
      } else {
        if (state.relays !== 7) return;
        const [x, z] = V35MapModels.worldPoint(building, ...V35MapModels.describe(building).doors[1].outside);
        V32Overhaul.playTone(180, 0.25, 0.12);
        notifyNamSoundEvent(x, 0, z, 22, 'CABINET_V36');
      }
      state.workshopMethod = method;
      advance('Đã lấy bản in gốc', method === 'toolkit'
        ? 'Bạn mở ngăn kỹ thuật êm bằng bộ dụng cụ. Mang bản in về Kho hồ sơ giao ca.'
        : 'Rơ-le đóng mạnh. Nếu Nam ở gần, ông ta có thể đến kiểm tra. Mang bản in về Kho hồ sơ giao ca.');
    };
    const controls = names.map((label, index) => ({
      id: 'relay-' + index, label,
      action: () => {
        if (state.stage !== 3) return;
        state.relays ^= relayMasks[index];
        SaveManager.saveCheckpoint();
        workshopPanel(building);
      }
    }));
    if (state.relays === 7) controls.push({ id: 'release', label: 'Mở ngăn bản in (gây tiếng động)', action: () => finish('relays') });
    if (V34Upgrade.state.extraItems.REPAIR_TOOLKIT > 0) {
      controls.push({ id: 'toolkit', label: 'Dùng bộ dụng cụ (mở êm)', action: () => finish('toolkit') });
    }
    const status = [1, 2, 4].map((bit, i) => 'Đèn ' + (i + 1) + ': ' + (state.relays & bit ? 'sáng' : 'tắt'));
    show('Tủ bản in xưởng bảo trì', 'Bật sáng cả ba đèn. Mỗi nút đảo trạng thái các đèn ghi trên nhãn.', controls, status.join(' · '));
  }

  function fileReceipt() {
    const items = V34Upgrade.state.extraItems;
    items.BATTERY_CELL++;
    V34Upgrade.state.everPickedExtra.BATTERY_CELL = true;
    TrapAndItemSystem.syncHUD();
    V34Upgrade.renderInventoryGridV34();
    advance('Biên bản Hồ số 07', archiveClue);
  }

  const handlers = [readVisitor, signalPanel, opticsPanel, workshopPanel, fileReceipt];
  const completed = [visitorClue, signalClue, lakeClue, 'Bản in đã lấy từ xưởng bảo trì.', archiveClue];

  function register(upgrade) {
    for (const [index, step] of steps.entries()) {
      const building = V35MapModels.allBuildings.find(item => item.route === step.route);
      const [x, z] = V35MapModels.worldPoint(building, ...V35MapModels.describe(building).interaction);
      const canReach = player => Math.abs(player.x - building.x) < building.width / 2 - 0.14 &&
        Math.abs(player.z - building.z) < building.depth / 2 - 0.14 && Math.abs(player.y || 0) < 1.15;
      upgrade.interactables.push({
        id: 'v36_' + step.route, x, y: 0, z, radius: 1.25, label: step.label, canReach,
        onUse: () => {
          if (!GameState.running || GameState.inModal || !canReach(GameState.player) ||
              Math.hypot(GameState.player.x - x, GameState.player.z - z) > 1.25) return;
          if (state.stage < index) show(step.label, steps[state.stage].objective);
          else if (state.stage > index) show(step.label, completed[index]);
          else if (index === 3) handlers[index](building);
          else handlers[index]();
        }
      });
    }
  }

  function journal() {
    const objective = steps[state.stage]?.objective || 'Hoàn thành. Đã nhận Biên bản Hồ số 07.';
    const clues = completed.slice(0, state.stage).map(clue =>
      '<li class="mt-1">' + clue + '</li>').join('');
    return '<section class="p-3 rounded-xl bg-slate-900 border border-amber-500/50">' +
      '<div class="font-bold text-amber-300">Hồ sơ ca đêm · ' + state.stage + '/5</div>' +
      '<p class="mt-1">' + objective + '</p>' +
      (clues ? '<ul class="mt-2 list-disc pl-5 text-slate-300">' + clues + '</ul>' : '') + '</section>';
  }

  return { register, restore, journal, serialize: () => ({ ...state, signal: [...state.signal] }) };
})();
