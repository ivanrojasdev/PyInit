"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const child_process_1 = require("child_process");
const path = __importStar(require("path"));
const PREVIEW_SCHEME = "pyinit-preview";
class PreviewContentProvider {
    contents = new Map();
    provideTextDocumentContent(uri) {
        return this.contents.get(uri.toString()) ?? "";
    }
    setContent(uri, content) {
        this.contents.set(uri.toString(), content);
    }
    clearContent(uri) {
        this.contents.delete(uri.toString());
    }
}
function activate(context) {
    const provider = new PreviewContentProvider();
    let updateSession;
    const previewProvider = vscode.workspace.registerTextDocumentContentProvider(PREVIEW_SCHEME, provider);
    context.subscriptions.push(previewProvider);
    async function clearSession(session) {
        if (updateSession !== session) {
            return;
        }
        provider.clearContent(session.originalUri);
        provider.clearContent(session.previewUri);
        updateSession = undefined;
        await vscode.commands.executeCommand("setContext", "pyinit.diffReview", false);
    }
    function findComparisonTab(session) {
        for (const group of vscode.window.tabGroups.all) {
            for (const tab of group.tabs) {
                const input = tab.input;
                if (input instanceof vscode.TabInputTextDiff &&
                    input.original.toString() ===
                        session.originalUri.toString() &&
                    input.modified.toString() ===
                        session.previewUri.toString()) {
                    return tab;
                }
            }
        }
        return undefined;
    }
    const tabsListener = vscode.window.tabGroups.onDidChangeTabs(async () => {
        const session = updateSession;
        if (!session) {
            return;
        }
        if (!findComparisonTab(session)) {
            await clearSession(session);
        }
    });
    context.subscriptions.push(tabsListener);
    async function closeComparison(session) {
        const comparisonTab = findComparisonTab(session);
        if (comparisonTab) {
            await vscode.window.tabGroups.close(comparisonTab);
        }
        await clearSession(session);
    }
    const generateCommand = vscode.commands.registerCommand("pyinit.generate", async (uri) => {
        const directory = uri?.fsPath ??
            vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!directory) {
            vscode.window.showErrorMessage("PyInit: No folder selected.");
            return;
        }
        if (updateSession) {
            vscode.window.showWarningMessage("PyInit: Finish the current comparison first.");
            return;
        }
        const enginePath = path.resolve(context.extensionPath, "bin", "pyinit-engine.exe");
        (0, child_process_1.execFile)(enginePath, [directory], async (error, stdout, stderr) => {
            if (error) {
                vscode.window.showErrorMessage(`PyInit: ${stderr || error.message}`);
                return;
            }
            const result = stdout.trim();
            if (result === "NO_PUBLIC_CLASSES") {
                vscode.window.showInformationMessage("PyInit: No public classes found.");
                return;
            }
            if (result === "CREATED") {
                vscode.window.showInformationMessage("PyInit: __init__.py generated successfully.");
                return;
            }
            if (result === "UP_TO_DATE") {
                vscode.window.showInformationMessage("PyInit: __init__.py is already up to date.");
                return;
            }
            if (result === "UPDATE_REQUIRED") {
                (0, child_process_1.execFile)(enginePath, [directory, "--preview"], async (previewError, previewStdout, previewStderr) => {
                    if (previewError) {
                        vscode.window.showErrorMessage(`PyInit: ${previewStderr || previewError.message}`);
                        return;
                    }
                    if (updateSession) {
                        return;
                    }
                    const fileUri = vscode.Uri.file(path.join(directory, "__init__.py"));
                    try {
                        const originalBytes = await vscode.workspace.fs.readFile(fileUri);
                        const originalContent = new TextDecoder().decode(originalBytes);
                        const sessionId = Date.now();
                        const originalUri = vscode.Uri.from({
                            scheme: PREVIEW_SCHEME,
                            path: `/${sessionId}/original/__init__.py`,
                        });
                        const previewUri = vscode.Uri.from({
                            scheme: PREVIEW_SCHEME,
                            path: `/${sessionId}/preview/__init__.py`,
                        });
                        const content = previewStdout;
                        provider.setContent(originalUri, originalContent);
                        provider.setContent(previewUri, content);
                        const session = {
                            fileUri,
                            originalUri,
                            previewUri,
                            content,
                        };
                        updateSession = session;
                        await vscode.commands.executeCommand("setContext", "pyinit.diffReview", true);
                        try {
                            await vscode.commands.executeCommand("vscode.diff", originalUri, previewUri, "PyInit: Comparación de __init__.py");
                            if (!findComparisonTab(session)) {
                                await clearSession(session);
                            }
                        }
                        catch (diffError) {
                            await clearSession(session);
                            vscode.window.showErrorMessage(`PyInit: Could not open comparison: ${String(diffError)}`);
                        }
                    }
                    catch (readError) {
                        vscode.window.showErrorMessage(`PyInit: Could not read __init__.py: ${String(readError)}`);
                    }
                });
                return;
            }
            vscode.window.showErrorMessage(`PyInit: Unexpected engine response: ${result}`);
        });
    });
    const acceptCommand = vscode.commands.registerCommand("pyinit.acceptUpdate", async () => {
        const session = updateSession;
        if (!session) {
            return;
        }
        try {
            await vscode.workspace.fs.writeFile(session.fileUri, Buffer.from(session.content, "utf8"));
            await closeComparison(session);
            vscode.window.showInformationMessage("PyInit: __init__.py updated successfully.");
        }
        catch (error) {
            vscode.window.showErrorMessage(`PyInit: Could not update __init__.py: ${String(error)}`);
        }
    });
    const cancelCommand = vscode.commands.registerCommand("pyinit.cancelUpdate", async () => {
        const session = updateSession;
        if (!session) {
            return;
        }
        await closeComparison(session);
        vscode.window.showInformationMessage("PyInit: Update cancelled. Original file preserved.");
    });
    context.subscriptions.push(generateCommand, acceptCommand, cancelCommand);
}
function deactivate() { }
//# sourceMappingURL=extension.js.map