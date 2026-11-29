const assert = require("node:assert/strict");
const { test } = require("node:test");
const { act, createElement } = require("react");
const { create } = require("react-test-renderer");
const { createMobileRuntime } = require("./mobile-runtime.cjs");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const origin = "https://api.example.test/gateway";
const success = (data) => Response.json({ success: true, data });
const unavailable = () => Response.json(
  { success: false, error: { message: "Unavailable" } },
  { status: 503 },
);

function deferred() {
  let resolve;
  const promise = new Promise((finish) => { resolve = finish; });
  return { promise, resolve };
}

async function render(t, component) {
  let root;
  await act(async () => { root = create(component); });
  t.after(async () => { await act(async () => root.unmount()); });
  return root;
}

const contents = (tree) => tree.root.findAllByType("Text").map((node) => node.children.join("")).join(" ");

function renderBrief(runtime) {
  const { AIBriefCard } = runtime.load("src/components/ui/AIBriefCard.jsx");
  const { useAIBrief } = runtime.load("src/hooks/useAIBrief.js");
  return function Brief({ scope }) {
    const state = useAIBrief(scope);
    return createElement(AIBriefCard, {
      ...state,
      onRetry: state.refresh,
      collapsible: false,
    });
  };
}

test("normalizes configured origins, versioned URLs, and Android defaults", () => {
  for (const suffix of ["", "/", "/api", "/api/v1/", "/api/v1/api/v1/"]) {
    const { load } = createMobileRuntime({ baseUrl: ` ${origin}${suffix} ` });
    const { API_ENDPOINTS } = load("src/config/api.js");
    assert.equal(API_ENDPOINTS.BASE_URL, origin);
    assert.equal(API_ENDPOINTS.AI.BRIEFING, origin + "/api/v1/ai/briefing");
    assert.equal(API_ENDPOINTS.AI.ANNOUNCEMENTS_SUMMARY, origin + "/api/v1/ai/announcements/summary");
    assert.equal(API_ENDPOINTS.AUTH.REFRESH, origin + "/api/v1/auth/refresh");
  }

  const { load } = createMobileRuntime({ os: "android" });
  assert.equal(load("src/config/api.js").API_ENDPOINTS.AI.BRIEFING, "http://10.0.2.2:5000/api/v1/ai/briefing");
});

test("uses JWT and refreshes once through the shared client", async (t) => {
  const { load, session } = createMobileRuntime({ baseUrl: origin + "/api/v1/" });
  const { setTokens } = load("src/services/apiClient.js");
  const { getAIBrief, selectAIBrief } = load("src/services/aiService.js");
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push({ url, auth: options.headers.Authorization });
    if (url.endsWith("/auth/refresh")) {
      assert.equal(options.method, "POST");
      assert.deepEqual(JSON.parse(options.body), { refreshToken: "original-refresh" });
      return success({ accessToken: "next-access", refreshToken: "next-refresh" });
    }
    if (options.headers.Authorization === "Bearer expired-access") {
      return Response.json({ success: false }, { status: 401 });
    }
    return success({ briefContent: "Upcoming lab at 11:00.", source: "rules" });
  });

  await setTokens({ accessToken: "expired-access", refreshToken: "original-refresh" });
  assert.deepEqual(selectAIBrief("home", await getAIBrief("daily", session.user)), {
    summary: "Upcoming lab at 11:00.",
    source: "rules",
  });
  assert.deepEqual(calls, [
    { url: origin + "/api/v1/ai/briefing", auth: "Bearer expired-access" },
    { url: origin + "/api/v1/auth/refresh", auth: undefined },
    { url: origin + "/api/v1/ai/briefing", auth: "Bearer next-access" },
  ]);
});

test("shares an active briefing by session and maps real sections independently", async (t) => {
  const { load, session } = createMobileRuntime({ baseUrl: origin });
  const { getAIBrief, selectAIBrief } = load("src/services/aiService.js");
  const fetch = t.mock.method(globalThis, "fetch", async () => success({
    briefContent: "Your daily overview.",
    source: "gemini",
    sections: {
      schedule: "Lab at 11:00.",
      tasks: "Report due Friday.",
      grades: "CGPA 3.10.",
    },
  }));
  const scopes = ["home", "schedule", "tasks", "grades"];
  const briefings = await Promise.all(scopes.map(() => getAIBrief("daily", session.user)));
  const summaries = scopes.map((scope, index) => selectAIBrief(scope, briefings[index]));
  assert.deepEqual(summaries.map(({ summary }) => summary), [
    "Your daily overview.", "Lab at 11:00.", "Report due Friday.", "CGPA 3.10.",
  ]);
  assert.deepEqual(summaries.map(({ source }) => source), ["gemini", "rules", "rules", "rules"]);
  assert.equal(fetch.mock.callCount(), 1);
  await getAIBrief("daily", session.user);
  assert.equal(fetch.mock.callCount(), 2);
  await Promise.all([
    getAIBrief("daily", session.user),
    getAIBrief("daily", { id: "another-student" }),
  ]);
  assert.equal(fetch.mock.callCount(), 4);
});

test("reads announcements from the paginated API payload", async (t) => {
  const { load } = createMobileRuntime({ baseUrl: origin });
  const { listAnnouncements } = load("src/services/communicationService.js");
  t.mock.method(globalThis, "fetch", async () => success({
    data: [{ title: "Course notice" }],
    meta: { total: 1, page: 1, limit: 20 },
  }));
  assert.deepEqual(await listAnnouncements(), [{ title: "Course notice" }]);
});

test("renders loading, unavailable with retry, and empty announcement results", async (t) => {
  const runtime = createMobileRuntime({ baseUrl: origin });
  const Brief = renderBrief(runtime);
  const initial = deferred();
  const fetch = t.mock.method(globalThis, "fetch", (url) => {
    assert.equal(url, origin + "/api/v1/ai/announcements/summary");
    if (fetch.mock.callCount() === 0) return initial.promise;
    return Promise.resolve(success({ summary: "No recent notices.", source: "rules", hasData: false }));
  });
  const tree = await render(t, createElement(Brief, { scope: "announcements" }));
  assert.equal(tree.root.findAllByProps({ accessibilityLabel: "Loading summary" }).length, 1);

  await act(async () => { initial.resolve(unavailable()); });
  assert.match(contents(tree), /Summary unavailable/);
  assert.doesNotMatch(contents(tree), /Math on Monday|final exam schedule/);

  const retry = tree.root.findAllByType("TouchableOpacity").find(({ props }) =>
    props.accessibilityRole === "button" && props.onPress
  );
  assert.ok(retry);
  await act(async () => retry.props.onPress());
  assert.equal(fetch.mock.callCount(), 2);
  assert.match(contents(tree), /No summary available yet/);
  assert.doesNotMatch(contents(tree), /Summary unavailable/);
});

test("renders backend data and discards responses from an earlier scope or account", async (t) => {
  const runtime = createMobileRuntime({ baseUrl: origin });
  const Brief = renderBrief(runtime);
  const pending = [deferred(), deferred(), deferred()];
  const fetch = t.mock.method(globalThis, "fetch", () => pending[fetch.mock.callCount()].promise);
  const tree = await render(t, createElement(Brief, { scope: "home" }));

  await act(async () => tree.update(createElement(Brief, { scope: "announcements" })));
  await act(async () => {
    pending[1].resolve(success({ summary: "Read the spring lab notice.", source: "gemini" }));
    pending[0].resolve(success({ briefContent: "Stale daily briefing.", source: "rules" }));
  });
  assert.match(contents(tree), /Read the spring lab notice/);
  assert.match(contents(tree), /Prioritized by Gemini/);
  assert.doesNotMatch(contents(tree), /Stale daily briefing/);

  runtime.session.focused = false;
  await act(async () => tree.update(createElement(Brief, { scope: "announcements" })));
  assert.doesNotMatch(contents(tree), /Read the spring lab notice/);
  runtime.session.user = { id: "another-student" };
  runtime.session.focused = true;
  await act(async () => tree.update(createElement(Brief, { scope: "announcements" })));
  assert.doesNotMatch(contents(tree), /Read the spring lab notice/);
  await act(async () => {
    pending[2].resolve(success({ summary: "Other student's public class notice.", source: "rules" }));
  });
  assert.match(contents(tree), /Other student's public class notice/);
});

test("switches between daily sections without repeating a loaded request", async (t) => {
  const runtime = createMobileRuntime({ baseUrl: origin });
  const Brief = renderBrief(runtime);
  const fetch = t.mock.method(globalThis, "fetch", async () => success({
    briefContent: "Today’s overview.",
    sections: { tasks: "Two outstanding assignments." },
    source: "rules",
  }));
  const tree = await render(t, createElement(Brief, { scope: "home" }));
  assert.match(contents(tree), /Today’s overview/);
  await act(async () => tree.update(createElement(Brief, { scope: "tasks" })));
  assert.match(contents(tree), /Two outstanding assignments/);
  assert.equal(fetch.mock.callCount(), 1);
});

test("a slow response cannot overwrite a newer retry", async (t) => {
  const { load } = createMobileRuntime();
  const { useAIRequest } = load("src/hooks/useAIRequest.js");
  const old = deferred();
  const next = deferred();
  let state;
  let requests = 0;
  const request = () => (requests++ === 0 ? old.promise : next.promise);

  function Probe() {
    state = useAIRequest(request);
    return createElement("Text", null, state.data);
  }

  const tree = await render(t, createElement(Probe));
  await act(async () => state.refresh());
  await act(async () => next.resolve("Newest response"));
  await act(async () => old.resolve("Stale response"));
  assert.equal(contents(tree), "Newest response");
});
