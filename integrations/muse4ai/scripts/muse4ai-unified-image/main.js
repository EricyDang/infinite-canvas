async function uploadReferences(images, apiKey, utils) {
    const ids = [];
    for (const image of images) {
        const blob = await utils.toBlob(image);
        const result = await utils.request({
            method: "post",
            url: utils.http.url("/references"),
            headers: { Authorization: "Bearer " + apiKey, "Content-Type": blob.type || "application/octet-stream" },
            data: blob,
        });
        if (!result.reference_id) throw new Error("Muse4AI 没有返回参考图编号。");
        ids.push(result.reference_id);
    }
    return ids;
}
async function main(params) {
    const { prompt, images, options, apiKey, utils } = params;
    if (options.count && options.count !== 1) throw new Error("请将生成数量设置为 1。");
    const ids = await uploadReferences(images, apiKey, utils);
    const body = { kind: "image", prompt, account: "auto" };
    if (ids.length === 1) body.reference_id = ids[0];
    if (ids.length > 1) body.reference_ids = ids;
    const created = await utils.http.post("/jobs", body);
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
