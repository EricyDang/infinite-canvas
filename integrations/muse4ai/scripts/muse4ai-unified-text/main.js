async function main(params) {
    const { messages, tools, utils } = params;
    if (tools) throw new Error("Muse4AI 暂不支持画布智能体工具操作，请用于普通文本生成。");
    const prompt = messages.map((message) => {
        const label = message.role === "user" ? "用户" : message.role === "assistant" ? "助手" : "系统";
        if (typeof message.content === "string") return label + ": " + message.content;
        if (!Array.isArray(message.content) || message.content.some((part) => part.type !== "text")) {
            throw new Error("Muse4AI 文本调用暂不支持图片或其他附件。");
        }
        return label + ": " + message.content.map((part) => part.text).join("\n");
    }).join("\n\n");
    const created = await utils.http.post("/jobs", { kind: "chat", prompt, account: "auto" });
    const id = created.jobs?.[0]?.id;
    if (!id) throw new Error("Muse4AI 没有返回任务编号。");
    const job = await utils.poll(
        () => utils.http.get("/jobs/" + encodeURIComponent(id)),
        (result) => {
            if (result.status === "succeeded") return result;
            if (result.status === "failed" || result.status === "cancelled") throw new Error(result.error?.message || "Muse4AI 文本任务失败或已取消。");
            if (result.status === "needs_review") throw new Error("Muse4AI 任务需要人工处理，请查看 Muse4AI 窗口。");
            return null;
        },
        { intervalMs: 3000, timeoutMs: 600000 }
    );
    if (!job.result?.text) throw new Error("Muse4AI 没有返回文本内容。");
    return job.result.text;
}
