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
    const { prompt, images, videos, audios, taskId, options, apiKey, utils } = params;
    if (taskId) {
        const job = await utils.http.get("/jobs/" + encodeURIComponent(taskId));
        if (job.status === "succeeded") {
            const output = job.outputs?.find((item) => item.kind === "video" && item.download_url);
            if (!output) return { status: "failed", message: "任务已完成，但没有找到可下载的视频。" };
            return { status: "completed", result: { url: output.download_url } };
        }
        if (job.status === "failed" || job.status === "cancelled") return { status: "failed", message: job.error?.message || "Muse4AI 视频任务失败或已取消。" };
        if (job.status === "needs_review") throw new Error("Muse4AI 视频任务需要人工处理，请查看 Muse4AI 窗口后继续查询。");
        return { status: "pending" };
    }
    if (videos.length || audios.length || (options.mode === "frames" && images.length > 1)) {
        throw new Error("暂不支持视频、音频参考素材或首尾帧组合。");
    }
    const ids = await uploadReferences(images, apiKey, utils);
    const body = { kind: "video", prompt, account: "auto" };
    if (ids.length === 1) body.reference_id = ids[0];
    if (ids.length > 1) body.reference_ids = ids;
    const created = await utils.http.post("/jobs", body);
    const id = created.jobs?.[0]?.id;
    if (!id) throw new Error("Muse4AI 没有返回任务编号。");
    return { id };
}
