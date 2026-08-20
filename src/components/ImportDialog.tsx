import * as React from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useLifeStore } from "@/store/useLifeStore";

export function ImportDialog() {
  const open = useLifeStore((s) => s.importOpen);
  const setOpen = useLifeStore((s) => s.setImportOpen);
  const loadRLE = useLifeStore((s) => s.loadRLE);
  const [text, setText] = React.useState("");
  const [msg, setMsg] = React.useState<{ ok: boolean; text: string } | null>(null);

  const doLoad = () => {
    const r = loadRLE(text);
    if (r.ok) {
      setMsg({ ok: true, text: `已加载 ${r.cells} 格（居中放置）` });
      setText("");
      setTimeout(() => {
        setOpen(false);
        setMsg(null);
      }, 800);
    } else {
      setMsg({ ok: false, text: r.error ?? "解析失败" });
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(b) => {
        setOpen(b);
        if (!b) setMsg(null);
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>导入 RLE</DialogTitle>
          <DialogDescription>
            粘贴 RLE 文本（可从 Golly 或 LifeWiki 复制），加载后居中放置到画布。
          </DialogDescription>
        </DialogHeader>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          spellCheck={false}
          placeholder="bo$2bo$3o!"
          className="w-full rounded-md border border-input bg-transparent p-2 font-mono text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          aria-label="RLE 文本"
        />
        {msg && (
          <p className={msg.ok ? "text-sm text-primary" : "text-sm text-destructive"}>{msg.text}</p>
        )}
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
            取消
          </Button>
          <Button size="sm" onClick={doLoad} disabled={!text.trim()}>
            加载
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
