import React, { useEffect, useRef, useState } from "react";
import { useCMS } from "tinacms";
import type { Editor, EditorConfiguration } from "codemirror";
import type { marked as Parser } from "marked";
import type DOMPurify from "dompurify";

declare const CodeMirror: (
	el: HTMLElement,
	options: EditorConfiguration,
) => Editor;
declare const marked: typeof Parser;
declare global {
	interface Window {
		DOMPurify: typeof DOMPurify;
	}
}

type Field = { input: { value: string; onChange: (s: string) => void } };
export function MarkdownField({ input }: Field) {
	const cms = useCMS();
	const container = useRef<HTMLDivElement>(null);
	const preview = useRef<HTMLElement>(null);
	const cm = useRef<Editor | null>(null);
	const change = useRef(input.onChange);
	change.current = input.onChange;
	const [view, setView] = useState("分屏");
	const [full, setFull] = useState(false);
	const [status, setStatus] = useState("");
	const text = input.value || "";
	const surround = (prefix: string, suffix = "", fallback = "文字") => {
		const ed = cm.current!;
		const selection = ed.getSelection() || fallback;
		const start = ed.indexFromPos(ed.getCursor("from"));
		ed.replaceSelection(prefix + selection + suffix);
		ed.setSelection(
			ed.posFromIndex(start + prefix.length),
			ed.posFromIndex(start + prefix.length + selection.length),
		);
		ed.focus();
	};
	const insert = (item: {
		filename: string;
		directory: string;
		src?: string;
		type: "file" | "dir";
	}) => {
		const src = cms.media.store.parse?.(item) || item.src;
		if (!src) return;
		cm.current!.replaceSelection(
			"![" +
				item.filename.replace(/[\[\]]/g, "") +
				"](" +
				src.replace(/ /g, "%20") +
				")",
		);
		cm.current!.focus();
	};
	async function upload(file: File) {
		setStatus("正在上传图片…");
		try {
			const [media] = await cms.media.persist([{ file, directory: "" }]);
			insert(media);
			setStatus("");
		} catch {
			setStatus("图片上传失败，请用图库重试");
		}
	}
	useEffect(() => {
		const editor = CodeMirror(container.current!, {
			value: text,
			mode: "gfm",
			lineWrapping: true,
			lineNumbers: true,
			tabSize: 2,
			indentUnit: 2,
			extraKeys: {
				"Ctrl-B": () => surround("**", "**"),
				"Ctrl-I": () => surround("*", "*"),
				"Ctrl-K": () => surround("[", "](https://)", "链接"),
				Esc: () => setFull(false),
			},
		});
		cm.current = editor;
		editor.on("change", () => change.current(editor.getValue()));
		editor.on("scroll", () => {
			const pane = preview.current;
			if (!pane) return;
			const { top, height, clientHeight } = editor.getScrollInfo();
			pane.scrollTop =
				(top / Math.max(height - clientHeight, 1)) *
				(pane.scrollHeight - pane.clientHeight);
		});
		const wrapper = editor.getWrapperElement();
		const receive = (e: ClipboardEvent | DragEvent) => {
			const file = ("clipboardData" in e ? e.clipboardData : e.dataTransfer)
				?.files[0];
			if (!file?.type.startsWith("image/")) return;
			e.preventDefault();
			e.stopPropagation();
			void upload(file);
		};
		wrapper.addEventListener("paste", receive, true);
		wrapper.addEventListener("drop", receive, true);
		return () => {
			wrapper.remove();
			cm.current = null;
		};
	}, []);
	useEffect(() => {
		if (cm.current && cm.current.getValue() !== text) cm.current.setValue(text);
	}, [text]);
	useEffect(() => {
		cm.current?.refresh();
	}, [full, view]);
	const tools = [
		["H2", "## ", "", "小标题"],
		["粗体", "**", "**"],
		["斜体", "*", "*"],
		["链接", "[", "](https://)", "链接"],
		["引用", "> ", ""],
		["列表", "- ", ""],
		["任务", "- [ ] ", ""],
		["代码", "\n```\n", "\n```\n", "代码"],
		["表格", "\n| ", " | 列二 |\n| --- | --- |\n| 内容 | 内容 |\n", "列一"],
	];
	const html =
		view === "编辑"
			? ""
			: window.DOMPurify.sanitize(
					marked.parse(text, { async: false, gfm: true }) as string,
					{
						USE_PROFILES: { html: true },
						FORBID_TAGS: ["style", "form", "input", "button"],
						FORBID_ATTR: ["style", "id", "name"],
					},
				);
	return (
		<section className={"az-md" + (full ? " az-wide" : "")}>
			<div className="az-bar">
				<strong>Markdown</strong>
				{["编辑", "分屏", "预览"].map((label) => (
					<button
						key={label}
						type="button"
						aria-pressed={view === label}
						onClick={() => setView(label)}
					>
						{label}
					</button>
				))}
				<button type="button" onClick={() => setFull(!full)}>
					{full ? "退出专注" : "专注写作"}
				</button>
			</div>
			{view !== "预览" && (
				<div className="az-tools">
					{tools.map(([label, p, s, f]) => (
						<button key={label} type="button" onClick={() => surround(p, s, f)}>
							{label}
						</button>
					))}
					<button
						type="button"
						onClick={() => cms.media.open({ onSelect: insert })}
					>
						图库
					</button>
				</div>
			)}
			<div className="az-body">
				<div className="az-source" ref={container} hidden={view === "预览"} />
				{view !== "编辑" && (
					<article
						ref={preview}
						className="az-preview"
						onClick={(e) => {
							const link = (e.target as HTMLElement).closest("a");
							if (link) {
								e.preventDefault();
								if (/^https?:/.test(link.href))
									window.open(link.href, "_blank", "noopener,noreferrer");
							}
						}}
						dangerouslySetInnerHTML={{ __html: html }}
					/>
				)}
			</div>
			<div className="az-foot">
				{status || "支持粘贴或拖入图片 · Ctrl+B 加粗 · Ctrl+K 链接"}
				<span>{text.replace(/\s/g, "").length} 字</span>
			</div>
		</section>
	);
}
