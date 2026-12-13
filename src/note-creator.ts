import { App, Modal, Notice, Setting, TFile, normalizePath } from 'obsidian';

/** Frontmatter holding the group's shared tags, so the new note lands in it. */
function buildBody(tags: string[]): string {
	const lines = tags.map((tag) => `  - ${JSON.stringify(tag)}`).join('\n');
	return `---\ntags:\n${lines}\n---\n\n`;
}

/**
 * Ask for a title, then create a note in the given folder carrying the
 * group's shared tags. A note created from a relation group belongs next to
 * the note you were reading, so the folder comes from that note.
 */
export class NewRelatedNoteModal extends Modal {
	private name = '';
	private submitting = false;

	constructor(
		app: App,
		private folder: string,
		private tags: string[],
	) {
		super(app);
	}

	onOpen(): void {
		this.titleEl.setText('新建关联笔记');
		new Setting(this.contentEl)
			.setName('笔记名称')
			.setDesc(`将写入标签：${this.tags.map((tag) => `#${tag}`).join(' ')}`)
			.addText((text) => {
				text.setPlaceholder('未命名').onChange((value) => {
					this.name = value;
				});
				text.inputEl.addEventListener('keydown', (event) => {
					if (event.key !== 'Enter') return;
					event.preventDefault();
					void this.submit();
				});
				text.inputEl.focus();
			});
		new Setting(this.contentEl).addButton((button) =>
			button
				.setButtonText('创建')
				.setCta()
				.onClick(() => void this.submit()),
		);
	}

	private async submit(): Promise<void> {
		if (this.submitting) return;
		this.submitting = true;
		const name = this.name.trim() || '未命名';
		const path = normalizePath(this.folder ? `${this.folder}/${name}.md` : `${name}.md`);
		if (this.app.vault.getAbstractFileByPath(path)) {
			this.submitting = false;
			new Notice(`已存在同名笔记：${path}`);
			return;
		}
		try {
			const file: TFile = await this.app.vault.create(path, buildBody(this.tags));
			this.close();
			// Open in the main area, never in the sidebar leaf that hosts the panel.
			const { workspace } = this.app;
			const leaf = workspace.getMostRecentLeaf(workspace.rootSplit) ?? workspace.getLeaf('tab');
			await leaf.openFile(file, { active: true });
		} catch (error) {
			this.submitting = false;
			new Notice(`新建笔记失败：${String(error)}`);
		}
	}

	onClose(): void {
		this.contentEl.empty();
	}
}
