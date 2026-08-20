import { Board } from "@/components/Board";
import { HelpDialog } from "@/components/HelpDialog";
import { ImportDialog } from "@/components/ImportDialog";
import { StatusBar } from "@/components/StatusBar";
import { Toolbar } from "@/components/Toolbar";
import { useLifeLoop } from "@/hooks/useLifeLoop";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";

export default function App() {
  useLifeLoop();
  useKeyboardShortcuts();
  return (
    <div className="flex h-full flex-col overflow-hidden">
      <Toolbar />
      <main className="relative flex-1 overflow-hidden">
        <Board />
      </main>
      <StatusBar />
      <HelpDialog />
      <ImportDialog />
    </div>
  );
}
