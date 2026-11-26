function toggleSidebar() {
  document.getElementById("sidebar").classList.toggle("show")
  document.getElementById("overlay").classList.toggle("show")
}

async function loadPage(page) {
  const res = await fetch(`/pages/${page}`)
  const html = await res.text()

  document.getElementById("content").innerHTML = html

  if (page === 'dashboard') {
    document.getElementById("page-title").innerText = "Dashboard"
    document.getElementById("page-subtitle").innerText = "Hisperia Services"
    getStatus()
  } else if (page === 'api') {
    document.getElementById("page-title").innerText = "API Services"
    document.getElementById("page-subtitle").innerText = "Hisperia Engine"
  } else if (page === 'account') {
    document.getElementById("page-title").innerText = "Account"
    document.getElementById("page-subtitle").innerText = "Your profile"
  }

  history.pushState({}, "", page === 'dashboard' ? '/' : `/${page}`)
}

async function getStatus() {
  try {
    const response = await fetch("/status")
    const data = await response.json()

    const statusEl = document.getElementById("bot-status")
    const groupsEl = document.getElementById("groups")
    const messageEl = document.getElementById("message-count")
    const ramEl = document.getElementById("ram-usage")
    const usageFill = document.querySelector(".usage-fill")
    const usageSmall = document.querySelector(".card small")

    if (!statusEl || !groupsEl || !messageEl || !ramEl) return

    statusEl.innerText = data.status || "OFFLINE"
    statusEl.style.color = data.status === "ONLINE" ? "#22c55e" : "#ef4444"

    groupsEl.innerText = data.groups ?? 0
    messageEl.innerText = data.messages ?? 0

    const ramMatch = String(data.ram || "").match(/(\d+)/)
    if (ramMatch) {
      const used = parseInt(ramMatch[1])
      const maxRam = 1024
      const percent = ((used / maxRam) * 100).toFixed(1)

      ramEl.innerText = `${used}MB / ${maxRam}MB`
      if (usageFill) usageFill.style.width = percent + "%"
      if (usageSmall) usageSmall.innerText = `${percent}% Used`
    } else {
      ramEl.innerText = data.ram || "Unknown"
    }
  } catch (err) {
    const statusEl = document.getElementById("bot-status")
    if (statusEl) {
      statusEl.innerText = "OFFLINE"
      statusEl.style.color = "#ef4444"
    }
  }
}

async function restartBot() {
  const res = await fetch('/restart')
  const data = await res.json()
  alert(data.message || data.error || 'Done')
}

window.addEventListener('popstate', () => {
  const page = location.pathname.slice(1) || 'dashboard'
  loadPage(page)
})

window.addEventListener('DOMContentLoaded', async () => {
  await loadPage('dashboard')
  setInterval(getStatus, 5000)
})