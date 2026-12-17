async function parseResponse(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchHealth() {
  return parseResponse(await fetch("/api/health"));
}

export async function fetchStays({ status = "", petName = "" } = {}) {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (petName) params.set("petName", petName);
  const qs = params.toString();
  return parseResponse(await fetch(`/api/stays${qs ? `?${qs}` : ""}`));
}

export async function createStay(payload) {
  return parseResponse(
    await fetch("/api/stays", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
  );
}

export async function cancelStay(id) {
  return parseResponse(
    await fetch(`/api/stays/${id}/cancel`, {
      method: "PATCH",
    })
  );
}

export async function rescheduleStay(id, newDate) {
  return parseResponse(
    await fetch(`/api/stays/${id}/reschedule`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ newDate }),
    })
  );
}

export async function fetchReschedules(id) {
  return parseResponse(await fetch(`/api/stays/${id}/reschedules`));
}

export async function completeStay(id, loyaltyCode) {
  return parseResponse(
    await fetch(`/api/stays/${id}/complete`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ loyaltyCode }),
    })
  );
}

export async function fetchDailyReport(date) {
  const params = new URLSearchParams();
  if (date) params.set("date", date);
  return parseResponse(await fetch(`/api/reports/daily?${params.toString()}`));
}
