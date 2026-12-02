// @vitest-environment jsdom
import "../test/dialogStub";
import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import PostPage from "./PostPage";
import TeamsProvider from "../context/TeamsProvider";
import ViewerProvider from "../context/ViewerProvider";
import {
  buildComment,
  buildPost,
  commentsRoute,
  errJson,
  imageFile,
  okJson,
  postAuthor,
  postRoute,
  repliesRoute,
  route,
  sessionRoutes,
  stubFetch,
  stubObjectUrls,
} from "../test/fixtures";

stubObjectUrls();

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const post = buildPost({ id: 5, content: "What a comeback", commentCount: 2 });

function openPost(id = 5) {
  render(
    <MemoryRouter initialEntries={[`/posts/${id}`]}>
      <TeamsProvider>
        <ViewerProvider>
          <Routes>
            <Route path="/dashboard" element={<h1>Dashboard</h1>} />
            <Route path="/posts/:postId" element={<PostPage />} />
          </Routes>
        </ViewerProvider>
      </TeamsProvider>
    </MemoryRouter>,
  );
}

async function commentList() {
  return within(await screen.findByRole("list", { name: "Comment list" }));
}

it("shows the post with its comments and reply counts", async () => {
  stubFetch(
    postRoute(post),
    ...sessionRoutes,
    commentsRoute({
      5: [
        buildComment({ id: 1, postId: 5, content: "Unreal", replyCount: 2 }),
        buildComment({ id: 2, postId: 5, content: "Agreed" }),
      ],
    }),
  );
  openPost();

  expect(await screen.findByText("What a comeback")).toBeTruthy();

  const list = await commentList();
  expect(list.getByText("Unreal")).toBeTruthy();
  expect(list.getByText("Agreed")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Show 2 replies" })).toBeTruthy();
});

it("publishes a comment through the modal and bumps the count", async () => {
  const fetch = stubFetch(
    postRoute(post),
    ...sessionRoutes,
    commentsRoute({ 5: [] }),
    (url, init) =>
      url.pathname.endsWith("/posts/5/comments") && init?.method === "POST"
        ? okJson({
            comment: buildComment({ id: 9, postId: 5, content: "First!" }),
          })
        : null,
  );
  openPost();

  fireEvent.click(await screen.findByRole("button", { name: "Add comment" }));

  const form = await screen.findByRole("form", { name: "Add a comment" });
  expect(within(form).getByTitle("Add images").parentElement).toBe(
    within(form).getByText("0/500").parentElement,
  );
  fireEvent.change(within(form).getByLabelText(/your comment/i), {
    target: { value: "First!" },
  });
  expect(within(form).getByText("6/500")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Comment" }));

  const list = await commentList();
  expect(list.getByText("First!")).toBeTruthy();
  await waitFor(() => expect(screen.getByText("3")).toBeTruthy());

  const sent = fetch.mock.calls.find(([, init]) => init?.method === "POST");
  expect(JSON.parse(String(sent?.[1]?.body))).toEqual({
    content: "First!",
    parentId: null,
    images: [],
  });
});

it("prefills the modal when replying and sends the replied-to comment as parent", async () => {
  const fetch = stubFetch(
    postRoute(post),
    ...sessionRoutes,
    commentsRoute({
      5: [buildComment({ id: 1, postId: 5, content: "Root", replyCount: 1 })],
    }),
    repliesRoute({
      1: [
        buildComment({
          id: 2,
          postId: 5,
          parentId: 1,
          content: "A reply",
          author: { ...postAuthor, id: 99, username: "sam" },
        }),
      ],
    }),
    (url, init) =>
      url.pathname.endsWith("/posts/5/comments") && init?.method === "POST"
        ? okJson({
            comment: buildComment({
              id: 3,
              postId: 5,
              parentId: 1,
              content: "@sam yes",
            }),
          })
        : null,
  );
  openPost();

  fireEvent.click(await screen.findByRole("button", { name: "Show 1 reply" }));
  const reply = await screen.findByText("A reply");

  const replyArticle = reply.closest("article");
  fireEvent.click(
    within(replyArticle as HTMLElement).getByRole("button", { name: "Reply" }),
  );

  const field = await screen.findByLabelText(/your comment/i);
  expect((field as HTMLTextAreaElement).value).toBe("@sam ");

  fireEvent.change(field, { target: { value: "@sam yes" } });
  const dialog = within(screen.getByRole("dialog"));
  fireEvent.click(dialog.getByRole("button", { name: "Reply" }));

  await waitFor(() => {
    const sent = fetch.mock.calls.find(([, init]) => init?.method === "POST");
    expect(JSON.parse(String(sent?.[1]?.body))).toEqual({
      content: "@sam yes",
      parentId: 2,
      images: [],
    });
  });
});

it("expands a second level of replies and stops nesting there", async () => {
  stubFetch(
    postRoute(post),
    ...sessionRoutes,
    commentsRoute({
      5: [buildComment({ id: 1, postId: 5, content: "Root", replyCount: 1 })],
    }),
    repliesRoute({
      1: [
        buildComment({
          id: 2,
          postId: 5,
          parentId: 1,
          content: "Level one",
          replyCount: 1,
        }),
      ],
      2: [
        buildComment({ id: 3, postId: 5, parentId: 2, content: "Level two" }),
      ],
    }),
  );
  openPost();

  fireEvent.click(await screen.findByRole("button", { name: "Show 1 reply" }));
  fireEvent.click(await screen.findByRole("button", { name: "Show 1 reply" }));

  expect(await screen.findByText("Level two")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Show 1 reply" })).toBeNull();
});

it("drops the whole thread from the count when a root comment is deleted", async () => {
  stubFetch(
    postRoute(buildPost({ id: 5, commentCount: 3 })),
    ...sessionRoutes,
    commentsRoute({
      5: [
        buildComment({
          id: 1,
          postId: 5,
          content: "Root",
          replyCount: 2,
          author: { ...postAuthor, id: 7 },
        }),
      ],
    }),
    (url, init) =>
      url.pathname.endsWith("/comments/1") && init?.method === "DELETE"
        ? okJson({ removed: 3 })
        : null,
  );
  openPost();

  fireEvent.click(await screen.findByRole("button", { name: "Delete" }));

  await waitFor(() =>
    expect(screen.queryByRole("list", { name: "Comment list" })).toBeNull(),
  );
  expect(screen.getByText("0 comments")).toBeTruthy();
});

it("reacts to a comment without touching the post's own reactions", async () => {
  stubFetch(
    postRoute(post),
    ...sessionRoutes,
    commentsRoute({
      5: [buildComment({ id: 1, postId: 5, content: "Unreal" })],
    }),
    route("/comments/1/reactions", () =>
      okJson({
        reactions: { counts: { like: 3, dislike: 0 }, viewerReaction: "like" },
      }),
    ),
  );
  openPost();
  const comments = await commentList();

  fireEvent.click(comments.getByRole("button", { name: "Like" }));

  await waitFor(() =>
    expect(
      comments.getByRole("button", { name: "Show who liked this" }).textContent,
    ).toBe("3"),
  );
  const postCard = within(screen.getByText(post.content).closest("article")!);
  expect(
    postCard.getByRole("button", { name: "Show who liked this" }).textContent,
  ).toBe("0");
});

it("opens the people who disliked a comment from its count", async () => {
  stubFetch(
    postRoute(post),
    ...sessionRoutes,
    commentsRoute({
      5: [
        buildComment({
          id: 1,
          postId: 5,
          content: "Unreal",
          reactions: {
            counts: { like: 0, dislike: 1 },
            viewerReaction: "dislike",
          },
        }),
      ],
    }),
    route("/comments/1/reactions", () =>
      okJson({
        users: [{ ...postAuthor, id: 9, username: "sam", firstName: "Sam" }],
        nextCursor: null,
      }),
    ),
  );
  openPost();
  const comments = await commentList();

  fireEvent.click(
    comments.getByRole("button", { name: "Show who disliked this" }),
  );

  const list = within(await screen.findByRole("list", { name: "Disliked by" }));
  expect(list.getByText("@sam")).toBeTruthy();
});

it("hides the delete action on comments the viewer cannot remove", async () => {
  stubFetch(
    postRoute(buildPost({ id: 5, author: { ...postAuthor, id: 42 } })),
    ...sessionRoutes,
    commentsRoute({
      5: [
        buildComment({
          id: 1,
          postId: 5,
          content: "Not mine",
          author: { ...postAuthor, id: 99, username: "sam" },
        }),
      ],
    }),
  );
  openPost();

  await screen.findByText("Not mine");
  expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
});

it("reports a post that could not be found", async () => {
  stubFetch(
    (url, init) =>
      /\/posts\/5$/.test(url.pathname) && (init?.method ?? "GET") === "GET"
        ? errJson(404)
        : null,
    ...sessionRoutes,
    commentsRoute({ 5: [] }),
  );
  openPost();

  expect(await screen.findByText("This post does not exist.")).toBeTruthy();
});

it("uploads an attached image with a comment and shows it in the thread", async () => {
  const image = "https://res.cloudinary.com/demo/image/upload/one";
  const fetch = stubFetch(
    postRoute(post),
    ...sessionRoutes,
    commentsRoute({ 5: [] }),
    route("/images/attachment", () => okJson({ url: image, publicId: "one" })),
    (url, init) =>
      url.pathname.endsWith("/posts/5/comments") && init?.method === "POST"
        ? okJson({
            comment: buildComment({
              id: 9,
              postId: 5,
              content: "Look",
              images: [image],
            }),
          })
        : null,
  );
  openPost();

  fireEvent.click(await screen.findByRole("button", { name: "Add comment" }));
  const form = await screen.findByRole("form", { name: "Add a comment" });
  fireEvent.change(within(form).getByLabelText(/your comment/i), {
    target: { value: "Look" },
  });
  fireEvent.change(within(form).getByLabelText("Images"), {
    target: { files: [imageFile()] },
  });
  fireEvent.click(screen.getByRole("button", { name: "Comment" }));

  const list = await commentList();
  await waitFor(() =>
    expect(
      list.getByRole("img", { name: /Images by/ }).getAttribute("src"),
    ).toBe(image),
  );
  const sent = fetch.mock.calls.find(
    ([url, init]) =>
      String(url).endsWith("/comments") && init?.method === "POST",
  );
  expect(JSON.parse(String(sent?.[1]?.body)).images).toEqual([image]);
});

it("returns to the dashboard after deleting the post", async () => {
  stubFetch(
    (url, init) =>
      init?.method === "DELETE" && url.pathname === "/posts/5"
        ? okJson({ deleted: 5 })
        : null,
    postRoute(post),
    ...sessionRoutes,
    commentsRoute(),
  );
  openPost();

  fireEvent.click(await screen.findByRole("button", { name: "Post options" }));
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  const dialog = within(
    await screen.findByRole("dialog", { name: "Delete post" }),
  );
  fireEvent.click(dialog.getByRole("button", { name: "Delete" }));

  expect(
    await screen.findByRole("heading", { name: "Dashboard" }),
  ).toBeTruthy();
});
