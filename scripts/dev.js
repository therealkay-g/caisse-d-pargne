const { spawn, exec } = require('child_process');
const http = require('http');
const path = require('path');
const fs = require('fs');

console.log("Démarrage de l'environnement de développement...");

// Étape 1 : Lancer le serveur Vite
const viteProcess = spawn('npx', ['vite'], {
  shell: true,
  stdio: 'pipe',
  cwd: path.resolve(__dirname, '..')
});

viteProcess.stdout.on('data', (data) => {
  const line = data.toString();
  console.log(`[Vite] ${line.trim()}`);
});

viteProcess.stderr.on('data', (data) => {
  console.error(`[Vite ERR] ${data.toString().trim()}`);
});

// Étape 2 : Compiler le processus principal Electron
function compileMain() {
  return new Promise((resolve, reject) => {
    console.log("Compilation du processus principal Electron (TypeScript)...");
    exec('npx tsc -p tsconfig.main.json', { cwd: path.resolve(__dirname, '..') }, (error, stdout, stderr) => {
      if (error) {
        console.error("Erreur de compilation TypeScript :");
        console.error(stdout);
        console.error(stderr);
        reject(error);
      } else {
        console.log("Compilation TypeScript terminée avec succès !");
        resolve();
      }
    });
  });
}

// Étape 3 : Attendre que Vite soit disponible
function waitForVite() {
  return new Promise((resolve) => {
    const check = () => {
      http.get('http://localhost:5173', (res) => {
        console.log("Vite est prêt sur http://localhost:5173");
        resolve();
      }).on('error', () => {
        setTimeout(check, 250);
      });
    };
    check();
  });
}

// Étape 4 : Lancer Electron
async function start() {
  try {
    await compileMain();
    await waitForVite();
    
    console.log("Lancement d'Electron...");
    const electronProcess = spawn('npx', ['electron', 'dist/main/main.js'], {
      shell: true,
      stdio: 'inherit',
      cwd: path.resolve(__dirname, '..')
    });

    electronProcess.on('close', (code) => {
      console.log(`Processus Electron quitté avec le code ${code}`);
      // Arrêter le serveur Vite
      viteProcess.kill();
      process.exit(code);
    });
  } catch (err) {
    console.error("Échec du démarrage de l'environnement de développement :", err);
    viteProcess.kill();
    process.exit(1);
  }
}

start();
