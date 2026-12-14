import type { PlasmoCSConfig } from "plasmo"
import { useEffect, useRef } from "react"

import { getCache, type PageBattleData } from "~utils"

import Battle from "./Battle"

export const config: PlasmoCSConfig = { matches: ["<all_urls>"] }

export default function PageBattle() {
  const container = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let battle: Battle | undefined
    let stopped = false
    let settings: PageBattleData = {}
    function apply() {
      if (stopped || !container.current) return
      if (!settings.started) {
        battle?.destroy()
        battle = undefined
        return
      }
      battle ??= new Battle(container.current)
      const s = settings
      battle.maxFps = s.maxFps ?? 60
      battle.rocketAccelerated = s.rocketAccelerated ?? 1200
      battle.rocket.deceleratedCoefficient = s.rocketDeceleratedCoefficient ?? 2
      battle.rocket.degSpeed = s.rocketDegSpeed ?? 300
      battle.rocket.bulletSpeed = s.bulletSpeed ?? 500
      if (s.firingRate && s.firingRate !== battle.rocket.firingRate) {
        battle.rocket.firingRate = s.firingRate
      }
    }
    const receive = (message: string, sender: chrome.runtime.MessageSender) => {
      if (sender.id !== chrome.runtime.id || typeof message !== "string") return
      settings = { ...settings, ...JSON.parse(message) }
      apply()
    }
    chrome.runtime.onMessage.addListener(receive)
    getCache().then((cache) => {
      settings = { ...cache, ...settings }
      apply()
    })
    return () => {
      stopped = true
      chrome.runtime.onMessage.removeListener(receive)
      battle?.destroy()
    }
  }, [])
  return (
    <div
      ref={container}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 19980403,
        pointerEvents: "none"
      }}
    />
  )
}
