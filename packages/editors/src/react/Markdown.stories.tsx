import preview from "@construkt-kit/story-kit/preview";
import { Box, Chat, Stack } from "@construkt-kit/ui";
import { SparklesIcon } from "lucide-react";

import { Markdown } from "./Markdown";

const meta = preview.meta({
  title: "Editors/Markdown",
  component: Markdown,
  tags: ["autodocs"],
});

const REPLY = `## Wave 2 is ready to field

I checked the questionnaire against last wave's and found **three changes** worth a look:

1. *Q4* now asks about the past **three** months, not six.
2. The brand list adds \`Nordlicht\` and drops \`Vela\`.
3. Routing after Q7 skips the usage block for lapsed buyers.

> Trend tables for Q4 won't line up with wave 1.

Read [the fielding guide](https://example.com/guide) before you launch.

### What I left alone

- Quotas, which still sum to 1,000
- The screener

\`\`\`
@q4 in [1, 2] and not asked(@q7)
\`\`\`

---

Ask me to draft the change note.`;

export const AgentReply = meta.story({
  render: () => (
    <Box maxW="xl">
      <Markdown>{REPLY}</Markdown>
    </Box>
  ),
});

const GFM = `| Wave | Completes | Median length |
| :--- | ---: | ---: |
| 1 | 1,012 | 14 min |
| 2 | 986 | 13 min |

- [x] Translate the screener
- [ ] Approve the German version

~~Field on Monday~~ Field on Tuesday, details at https://example.com/schedule.`;

export const TablesAndTasks = meta.story({
  render: () => (
    <Box maxW="xl">
      <Markdown>{GFM}</Markdown>
    </Box>
  ),
});

const UNSAFE = `Raw HTML shows as typed: <b onclick="steal()">bold?</b>

<script>alert("no")</script>

An image only links to its source: ![Wave 2 chart](https://example.com/chart.png)

A [script link](javascript:alert(1)) keeps its text and loses its target.`;

export const UntrustedInput = meta.story({
  render: () => (
    <Box maxW="xl">
      <Markdown>{UNSAFE}</Markdown>
    </Box>
  ),
});

export const HeadingLevels = meta.story({
  render: () => (
    <Stack
      gap="6"
      maxW="xl"
    >
      <Markdown headingLevel={2}>
        {"# Summary\n\nTop-level headings render as h2 here.\n\n## Detail\n\nAnd these as h3."}
      </Markdown>
      <Markdown>{"# Summary\n\nBy default a `#` heading renders as h3."}</Markdown>
    </Stack>
  ),
});

export const InChatMessage = meta.story({
  render: () => (
    <Stack
      role="log"
      gap="4"
      maxW="360px"
    >
      <Chat.Message sender="user">Which brands moved most since wave 1?</Chat.Message>
      <Chat.Message
        sender="assistant"
        name="Assistant"
        icon={<SparklesIcon />}
      >
        <Markdown>
          {
            "**Nordlicht** gained 6 points of awareness, the most of any brand.\n\n- Vela fell 4 points\n- The rest moved less than 2"
          }
        </Markdown>
      </Chat.Message>
    </Stack>
  ),
});
