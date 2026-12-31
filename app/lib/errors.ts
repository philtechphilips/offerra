/** What to tell someone when a request fails: the server's own words when it has some. */
export function errorMessage(err: unknown, fallback = "Something went wrong. Try again.") {
    const e = err as { code?: string; message?: string; response?: { status?: number; data?: { message?: string } } };
    if (e?.response?.status === 429) return "That’s a lot at once. Wait a minute, then try again.";
    if (e?.response?.data?.message) return e.response.data.message;
    if (e?.code === "ERR_NETWORK") return "You seem to be offline. Check your connection and try again.";
    if (e?.code === "ECONNABORTED" || e?.response?.status === 504) return "That took too long. Try again.";
    return fallback;
}

export function errorCode(err: unknown) {
    return (err as { response?: { data?: { error_code?: string } } })?.response?.data?.error_code ?? null;
}
