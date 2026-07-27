const { uid, weightedPick, weightedSample, weightedOrder } = require('../../utils/draw')
const { PRESET_SCENES } = require('../../data/presets')

const STORAGE_KEY = 'wanyong-selector-v1'

const MODES = [
  { key: 'single', label: '天选一个' },
  { key: 'multi', label: '连抽不重复' },
  { key: 'sort', label: '帮我排优先级' },
]

const CREATE_ICONS = ['🌟', '🍀', '🦄', '🧭', '🎯', '🎈', '🌈', '🍉']

function formatTime(t) {
  const d = new Date(t)
  const now = new Date()
  const pad = (n) => (n < 10 ? '0' + n : '' + n)
  const hm = pad(d.getHours()) + ':' + pad(d.getMinutes())
  if (d.toDateString() === now.toDateString()) return hm
  return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + hm
}

Page({
  data: {
    scenes: [],
    activeSceneId: '',
    sceneName: '',
    sceneIcon: '',
    isBuiltin: true,
    mode: 'single',
    modes: MODES,
    rolling: false,
    displayLabel: '准备好了吗？',
    results: [],
    multiCount: 3,
    multiChoices: [2, 3, 4, 5, 6],
    enabledCount: 0,
    viewOptions: [],
    newOption: '',
    showOptions: true,
    history: [],
    showCreate: false,
    createName: '',
    createOptions: '',
    createIcons: CREATE_ICONS,
    createIcon: CREATE_ICONS[0],
  },

  onLoad() {
    this.loadState()
  },

  /* ---------- 状态读写 ---------- */

  loadState() {
    let scenes = PRESET_SCENES
    let history = []
    let activeSceneId = PRESET_SCENES[0].id
    let mode = 'single'
    try {
      const saved = wx.getStorageSync(STORAGE_KEY)
      if (saved && saved.scenes && saved.scenes.length) {
        const savedIds = {}
        saved.scenes.forEach((s) => { savedIds[s.id] = true })
        // 合并：保留用户数据，补充新增的内置场景
        scenes = saved.scenes.concat(PRESET_SCENES.filter((p) => !savedIds[p.id]))
        history = (saved.history || []).slice(0, 30)
        activeSceneId = saved.activeSceneId || scenes[0].id
        if (!scenes.some((s) => s.id === activeSceneId)) activeSceneId = scenes[0].id
        if (saved.mode === 'multi' || saved.mode === 'sort') mode = saved.mode
      }
    } catch (e) {}
    this.setData({ scenes, history, activeSceneId, mode })
    this.refreshView()
  },

  saveState() {
    const { scenes, history, activeSceneId, mode } = this.data
    try {
      wx.setStorageSync(STORAGE_KEY, { scenes, history, activeSceneId, mode })
    } catch (e) {}
  },

  activeScene() {
    return this.data.scenes.find((s) => s.id === this.data.activeSceneId) || this.data.scenes[0]
  },

  // 根据当前场景刷新派生视图数据（选项概率、启用数等）
  refreshView() {
    const sc = this.activeScene()
    if (!sc) return
    let total = 0
    sc.options.forEach((o) => { if (o.enabled) total += o.weight })
    const viewOptions = sc.options.map((o) => ({
      id: o.id,
      label: o.label,
      weight: o.weight,
      enabled: o.enabled,
      pct: o.enabled && total > 0 ? Math.round((o.weight / total) * 100) : 0,
    }))
    this.setData({
      sceneName: sc.name,
      sceneIcon: sc.icon,
      isBuiltin: !!sc.builtin,
      enabledCount: sc.options.filter((o) => o.enabled).length,
      viewOptions,
    })
  },

  updateOptions(options) {
    const scenes = this.data.scenes.map((s) =>
      s.id === this.data.activeSceneId ? Object.assign({}, s, { options }) : s
    )
    this.setData({ scenes })
    this.refreshView()
    this.saveState()
  },

  /* ---------- 场景 ---------- */

  selectScene(e) {
    if (this.data.rolling) return
    this.setData({
      activeSceneId: e.currentTarget.dataset.id,
      results: [],
      displayLabel: '准备好了吗？',
    })
    this.refreshView()
    this.saveState()
  },

  resetScene() {
    const preset = PRESET_SCENES.find((p) => p.id === this.data.activeSceneId)
    if (!preset) return
    wx.showModal({
      title: '恢复默认',
      content: '将放弃你对该场景选项的所有修改，确定吗？',
      confirmColor: '#f97316',
      success: (res) => {
        if (res.confirm) this.updateOptions(preset.options)
      },
    })
  },

  deleteScene() {
    const sc = this.activeScene()
    if (!sc || sc.builtin) return
    wx.showModal({
      title: '删除场景',
      content: `确定删除「${sc.name}」吗？`,
      confirmColor: '#ef4444',
      success: (res) => {
        if (!res.confirm) return
        const scenes = this.data.scenes.filter((s) => s.id !== sc.id)
        this.setData({ scenes, activeSceneId: scenes[0] ? scenes[0].id : '' })
        this.refreshView()
        this.saveState()
      },
    })
  },

  /* ---------- 抽取 ---------- */

  setMode(e) {
    if (this.data.rolling) return
    this.setData({ mode: e.currentTarget.dataset.mode })
    this.saveState()
  },

  setMultiCount(e) {
    this.setData({ multiCount: Number(e.currentTarget.dataset.n) })
  },

  draw() {
    if (this.data.rolling) return
    const sc = this.activeScene()
    const enabled = sc.options.filter((o) => o.enabled)
    if (!enabled.length) {
      wx.showToast({ title: '请先启用至少一个选项', icon: 'none' })
      return
    }
    const mode = this.data.mode
    let finalResults
    if (mode === 'single') {
      finalResults = [weightedPick(enabled).label]
    } else if (mode === 'multi') {
      const n = Math.min(this.data.multiCount, enabled.length)
      finalResults = weightedSample(enabled, n).map((o) => o.label)
    } else {
      finalResults = weightedOrder(enabled).map((o) => o.label)
    }

    this.setData({ rolling: true, results: [] })
    const duration = mode === 'sort' ? 1600 : 2200
    const start = Date.now()
    const tick = () => {
      const t = Date.now() - start
      if (t < duration) {
        const rand = enabled[Math.floor(Math.random() * enabled.length)]
        this.setData({ displayLabel: rand.label })
        const progress = t / duration
        this._timer = setTimeout(tick, 55 + progress * progress * 220)
      } else {
        this.setData({ rolling: false, results: finalResults, displayLabel: finalResults[0] })
        try {
          wx.vibrateShort({ type: 'medium' })
        } catch (err) {}
        this.pushHistory(finalResults)
      }
    }
    tick()
  },

  pushHistory(results) {
    const sc = this.activeScene()
    const modeLabel = MODES.find((m) => m.key === this.data.mode).label
    const text = this.data.mode === 'sort'
      ? results.map((r, i) => (i + 1) + '.' + r).join(' → ')
      : results.join('、')
    const record = {
      id: uid(),
      sceneName: sc.name,
      sceneIcon: sc.icon,
      modeLabel,
      text,
      timeText: formatTime(Date.now()),
    }
    this.setData({ history: [record].concat(this.data.history).slice(0, 30) })
    this.saveState()
  },

  clearHistory() {
    wx.showModal({
      title: '清空记录',
      content: '确定清空所有决定记录吗？',
      confirmColor: '#ef4444',
      success: (res) => {
        if (res.confirm) {
          this.setData({ history: [] })
          this.saveState()
        }
      },
    })
  },

  /* ---------- 选项编辑 ---------- */

  toggleOption(e) {
    const id = e.currentTarget.dataset.id
    const enabled = e.detail.value
    const sc = this.activeScene()
    this.updateOptions(sc.options.map((o) => (o.id === id ? Object.assign({}, o, { enabled }) : o)))
  },

  editLabel(e) {
    const id = e.currentTarget.dataset.id
    const label = e.detail.value.trim()
    if (!label) {
      this.refreshView()
      return
    }
    const sc = this.activeScene()
    this.updateOptions(sc.options.map((o) => (o.id === id ? Object.assign({}, o, { label }) : o)))
  },

  changeWeight(e) {
    const id = e.currentTarget.dataset.id
    const weight = Number(e.detail.value)
    const sc = this.activeScene()
    this.updateOptions(sc.options.map((o) => (o.id === id ? Object.assign({}, o, { weight }) : o)))
  },

  removeOption(e) {
    const id = e.currentTarget.dataset.id
    const sc = this.activeScene()
    this.updateOptions(sc.options.filter((o) => o.id !== id))
  },

  onNewOptionInput(e) {
    this.setData({ newOption: e.detail.value })
  },

  addOption() {
    const label = this.data.newOption.trim()
    if (!label) return
    const sc = this.activeScene()
    this.updateOptions(sc.options.concat([{ id: uid(), label, weight: 1, enabled: true }]))
    this.setData({ newOption: '' })
  },

  toggleOptionsPanel() {
    this.setData({ showOptions: !this.data.showOptions })
  },

  /* ---------- 自定义场景 ---------- */

  openCreate() {
    this.setData({ showCreate: true })
  },

  closeCreate() {
    this.setData({ showCreate: false, createName: '', createOptions: '', createIcon: CREATE_ICONS[0] })
  },

  noop() {},

  onCreateName(e) {
    this.setData({ createName: e.detail.value })
  },

  onCreateOptions(e) {
    this.setData({ createOptions: e.detail.value })
  },

  setCreateIcon(e) {
    this.setData({ createIcon: e.currentTarget.dataset.icon })
  },

  createScene() {
    const name = this.data.createName.trim()
    const labels = this.data.createOptions
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l)
    if (!name) {
      wx.showToast({ title: '先给场景起个名字', icon: 'none' })
      return
    }
    if (!labels.length) {
      wx.showToast({ title: '至少写一个选项', icon: 'none' })
      return
    }
    const scene = {
      id: 'custom-' + uid(),
      name,
      icon: this.data.createIcon,
      desc: '我的自定义场景',
      builtin: false,
      options: labels.map((label) => ({ id: uid(), label, weight: 1, enabled: true })),
    }
    this.setData({
      scenes: this.data.scenes.concat([scene]),
      activeSceneId: scene.id,
      showCreate: false,
      createName: '',
      createOptions: '',
      createIcon: CREATE_ICONS[0],
      results: [],
      displayLabel: '准备好了吗？',
    })
    this.refreshView()
    this.saveState()
  },
})
