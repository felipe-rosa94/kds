const fs = require("fs")
const path = require("path")

const rootDir = process.cwd()
const nextDir = path.join(rootDir, ".next")
const standaloneDir = path.join(nextDir, "standalone")
const standaloneNextDir = path.join(standaloneDir, ".next")

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, {recursive: true})
}

function copy(source, destination) {
  if (!fs.existsSync(source)) {
    return false
  }

  ensureDir(path.dirname(destination))
  fs.cpSync(source, destination, {recursive: true, force: true})
  return true
}

if (!fs.existsSync(standaloneDir)) {
  throw new Error(
    "Build standalone nao encontrado. Verifique se o next.config.mjs tem output: \"standalone\" e rode `next build` novamente."
  )
}

copy(path.join(rootDir, "public"), path.join(standaloneDir, "public"))
copy(path.join(nextDir, "static"), path.join(standaloneNextDir, "static"))
copy(path.join(rootDir, ".env"), path.join(standaloneDir, ".env"))
copy(path.join(rootDir, "ws-server.js"), path.join(standaloneDir, "ws-server.js"))

ensureDir(path.join(standaloneDir, "node_modules"))
copy(path.join(rootDir, "node_modules", "ws"), path.join(standaloneDir, "node_modules", "ws"))
copy(path.join(rootDir, "node_modules", "dotenv"), path.join(standaloneDir, "node_modules", "dotenv"))

const launcherPath = path.join(standaloneDir, "kds.js")

fs.writeFileSync(
  launcherPath,
  [
    'process.env.NODE_ENV = process.env.NODE_ENV || "production"',
    'require("./ws-server")',
    'require("./server")',
    "",
  ].join("\n"),
  "utf8"
)

console.log("Standalone preparado em .next/standalone")
