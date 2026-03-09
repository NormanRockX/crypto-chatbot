/**
 * Binance Skill Runner — executes binance-skill CLI commands.
 */
import { execFile } from 'child_process';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const BIN_PATH = resolve(__dirname, '../../bin/binance-skill');

export function runBinance(command, args = []) {
    return new Promise((resolve_, reject) => {
        const fullArgs = [command, ...args];
        console.log(`[Binance] ${BIN_PATH} ${fullArgs.join(' ')}`);

        execFile(BIN_PATH, fullArgs, {
            timeout: 15000,
            maxBuffer: 1024 * 1024,
            env: { ...process.env },
        }, (error, stdout, stderr) => {
            if (error) {
                console.error(`[Binance] Error:`, error.message);
                reject(new Error(`Binance skill error: ${error.message}`));
                return;
            }
            try {
                const data = JSON.parse(stdout);
                resolve_(data);
            } catch {
                // Return raw text if not JSON
                resolve_({ raw: stdout.trim() });
            }
        });
    });
}
