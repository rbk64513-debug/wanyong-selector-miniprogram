// 抽取引擎：加权随机
function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
}

// 加权随机抽取一个
function weightedPick(options) {
  let total = 0
  for (const o of options) total += o.weight
  let r = Math.random() * total
  for (const o of options) {
    r -= o.weight
    if (r <= 0) return o
  }
  return options[options.length - 1]
}

// 加权随机抽取 n 个，不重复
function weightedSample(options, n) {
  const pool = options.slice()
  const out = []
  while (pool.length > 0 && out.length < n) {
    const picked = weightedPick(pool)
    out.push(picked)
    pool.splice(pool.indexOf(picked), 1)
  }
  return out
}

// 加权随机排出完整优先级顺序
function weightedOrder(options) {
  return weightedSample(options, options.length)
}

module.exports = { uid, weightedPick, weightedSample, weightedOrder }
