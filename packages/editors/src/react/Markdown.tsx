import { type ComponentProps, type ComponentType, type ReactNode, useMemo } from "react";
import ReactMarkdown, { type Components, type ExtraProps } from "react-markdown";
import remarkGfm from "remark-gfm";

import { PROSE_ATTRIBUTE } from "../core/attributes";

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export interface MarkdownLinkProps {
  href: string;
  title?: string | undefined;
  children: ReactNode;
}

export interface MarkdownProps extends Omit<ComponentProps<"div">, "children"> {
  /**
   * The text: CommonMark with GitHub's tables, task lists, strikethrough and autolinks. Raw HTML
   * shows as typed, images as links to them, and links with unsafe protocols lose their target.
   */
  children: string;
  /**
   * The level a `#` heading renders at, so the text's headings sit under the page's own; deeper
   * ones follow, down to h6. Defaults to 3.
   */
  headingLevel?: HeadingLevel | undefined;
  /**
   * Renders every link and image link. The default opens other sites in a new tab; pass the
   * app's router link to keep its own pages in the app.
   */
  LinkComponent?: ComponentType<MarkdownLinkProps> | undefined;
}

interface MdastNode {
  type: string;
  value?: string;
  children?: MdastNode[];
}

const PHRASING_PARENTS = new Set([
  "paragraph",
  "heading",
  "emphasis",
  "strong",
  "delete",
  "link",
  "linkReference",
  "tableCell",
]);

function htmlAsText(node: MdastNode) {
  const children = node.children;
  if (!children) return;
  node.children = children.map((child) => {
    if (child.type !== "html") {
      htmlAsText(child);
      return child;
    }
    const text = { type: "text", value: child.value ?? "" };
    return PHRASING_PARENTS.has(node.type) ? text : { type: "paragraph", children: [text] };
  });
}

const remarkHtmlAsText = () => htmlAsText;

const REMARK_PLUGINS = [remarkGfm, remarkHtmlAsText];

const OTHER_SITE = /^https?:\/\//i;

function DefaultLink({ href, title, children }: MarkdownLinkProps) {
  const external = OTHER_SITE.test(href);
  return (
    <a
      href={href}
      title={title}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
    >
      {children}
    </a>
  );
}

type HeadingProps = ComponentProps<"h1"> & ExtraProps;

function headingComponent(depth: HeadingLevel, headingLevel: HeadingLevel) {
  const Tag = `h${Math.min(6, headingLevel + depth - 1) as HeadingLevel}` as const;
  return function Heading({ node: _node, ...props }: HeadingProps) {
    return (
      <Tag
        {...props}
        data-depth={depth}
      />
    );
  };
}

function isTaskList(className: string | undefined) {
  return className?.split(" ").includes("contains-task-list") ?? false;
}

function buildComponents(
  headingLevel: HeadingLevel,
  Link: ComponentType<MarkdownLinkProps>,
): Components {
  return {
    h1: headingComponent(1, headingLevel),
    h2: headingComponent(2, headingLevel),
    h3: headingComponent(3, headingLevel),
    h4: headingComponent(4, headingLevel),
    h5: headingComponent(5, headingLevel),
    h6: headingComponent(6, headingLevel),
    a: ({ href, title, children }) =>
      href ? (
        <Link
          href={href}
          title={title}
        >
          {children}
        </Link>
      ) : (
        <span>{children}</span>
      ),
    img: ({ src, alt, title }) =>
      typeof src === "string" && src ? (
        <Link
          href={src}
          title={title}
        >
          {alt || src}
        </Link>
      ) : (
        <span>{alt}</span>
      ),
    ul: ({ node: _node, className, ...props }) => (
      <ul
        {...props}
        data-task-list={isTaskList(className) ? "" : undefined}
      />
    ),
    ol: ({ node: _node, className, ...props }) => (
      <ol
        {...props}
        data-task-list={isTaskList(className) ? "" : undefined}
      />
    ),
    li: ({ node: _node, className, children, ...props }) =>
      className?.split(" ").includes("task-list-item") ? (
        <li
          {...props}
          data-task=""
        >
          <label>{children}</label>
        </li>
      ) : (
        <li {...props}>{children}</li>
      ),
    input: ({ node: _node, ...props }) => (
      <input
        {...props}
        readOnly
      />
    ),
  };
}

/**
 * Renders markdown that people or agents wrote, such as an agent's reply, as prose styled with the
 * kit's prose styles. Nothing in the text runs or loads: raw HTML shows as typed, images show as
 * links, and links keep only safe protocols.
 */
export function Markdown({
  children,
  headingLevel = 3,
  LinkComponent = DefaultLink,
  ...rest
}: MarkdownProps) {
  const components = useMemo(
    () => buildComponents(headingLevel, LinkComponent),
    [headingLevel, LinkComponent],
  );
  return (
    <div
      {...rest}
      {...{ [PROSE_ATTRIBUTE]: "" }}
    >
      <ReactMarkdown
        remarkPlugins={REMARK_PLUGINS}
        components={components}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
