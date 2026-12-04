async function main(params) {
    const { prompt, images, options, utils } = params;
    if (images && images.length) throw new Error("这个脚本目前只支持文字生成图片，暂不支持参考图。");
    if (options.count && options.count !== 1) throw new Error("请将生成数量设置为 1。");
    const created = await utils.http.post("/jobs", { kind: "image", prompt, account: "auto" });
    const id = created.jobs?.[0]?.id;
    if (!id) throw new Error("Muse4AI 没有返回任务编号。");
    const job = await utils.poll(
        () => utils.http.get("/jobs/" + encodeURIComponent(id)),
        (result) => {
            if (result.status === "succeeded") return result;
            if (result.status === "failed" || result.status === "cancelled") throw new Error(result.error?.message || "Muse4AI 任务失败或已取消。");
            if (result.status === "needs_review") throw new Error("Muse4AI 任务需要人工处理，请查看 Muse4AI 窗口。");
            return null;
        },
        { intervalMs: 3000, timeoutMs: 600000 }
    );
    const output = job.outputs?.find((item) => item.kind === "image" && item.download_url);
    if (!output) throw new Error("任务已完成，但没有找到可下载的图片。");
    return [await utils.toDataUrl(output.download_url)];
}
