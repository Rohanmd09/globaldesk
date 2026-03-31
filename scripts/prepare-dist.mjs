import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const projectRoot = process.cwd();
const linkPath = path.join(projectRoot, ".gd-next");
const tempRoot = path.join(os.tmpdir(), "globaldesk-next-build");
const targetPath = path.join(tempRoot, "dist");
const targetNodeModulesPath = path.join(tempRoot, "node_modules");
const projectNodeModulesPath = path.join(projectRoot, "node_modules");

fs.mkdirSync(targetPath, { recursive: true });

function removePathSync(target) {
  fs.rmSync(target, { recursive: true, force: true });
}

try {
  const current = fs.lstatSync(linkPath);

  if (current.isSymbolicLink()) {
    const resolved = fs.realpathSync(linkPath);

    if (path.resolve(resolved) === path.resolve(targetPath)) {
      console.log(`Build output already linked to ${targetPath}`);
    } else {
      removePathSync(linkPath);
    }
  } else {
    if (current.isDirectory()) {
      removePathSync(linkPath);
    } else {
      fs.unlinkSync(linkPath);
    }
  }
} catch (error) {
  if (error && typeof error === "object" && "code" in error && error.code !== "ENOENT") {
    throw error;
  }
}

if (!fs.existsSync(linkPath)) {
  fs.symlinkSync(targetPath, linkPath, "junction");
}

try {
  const currentNodeModules = fs.lstatSync(targetNodeModulesPath);

  if (currentNodeModules.isDirectory()) {
    removePathSync(targetNodeModulesPath);
  } else {
    fs.unlinkSync(targetNodeModulesPath);
  }
} catch (error) {
  if (error && typeof error === "object" && "code" in error && error.code !== "ENOENT") {
    throw error;
  }
}

fs.symlinkSync(projectNodeModulesPath, targetNodeModulesPath, "junction");
console.log(`Build output redirected to ${targetPath}`);
