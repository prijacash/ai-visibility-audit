export type SearchSource = {
  label: string;
  href: string;
};

export type WeeklyUserPoint = {
  /** First of the month the figure was reported. */
  date: string;
  label: string;
  weeklyUsersMillions: number;
  source: SearchSource;
};

export type SearchStat = {
  text: string;
  source: SearchSource;
};

export type SearchTrend = {
  /** Title of the ChatGPT weekly-user line. */
  title: string;
  caption: string;
  points: WeeklyUserPoint[];
  stats: SearchStat[];
};

/**
 * ChatGPT weekly active users, each point tied to a published source.
 * 500 million (Mar 2025), 900 million (Feb 2026), and 1 billion (Aug 2026)
 * are omitted because no source URL was available to link.
 * Google is not on this axis.
 */
export const searchTrend: SearchTrend = {
  title: "1.2 billion people use ChatGPT every week",
  caption: "ChatGPT went from 100 million weekly users in November 2023 to 1.2 billion by September 2026.",
  points: [
    {
      date: "2023-11-01",
      label: "Nov 2023",
      weeklyUsersMillions: 100,
      source: {
        label: "TechCrunch",
        href: "https://techcrunch.com/2023/11/06/openais-chatgpt-now-has-100-million-weekly-active-users/",
      },
    },
    {
      date: "2024-08-01",
      label: "Aug 2024",
      weeklyUsersMillions: 200,
      source: {
        label: "Axios",
        href: "https://www.axios.com/2024/08/29/openai-chatgpt-200-million-weekly-active-users",
      },
    },
    {
      date: "2024-12-01",
      label: "Dec 2024",
      weeklyUsersMillions: 300,
      source: {
        label: "The Verge",
        href: "https://www.theverge.com/2024/12/4/24313097/chatgpt-300-million-weekly-users",
      },
    },
    {
      date: "2025-02-01",
      label: "Feb 2025",
      weeklyUsersMillions: 400,
      source: {
        label: "CNBC",
        href: "https://www.cnbc.com/2025/02/20/openai-tops-400-million-users-despite-deepseeks-emergence.html",
      },
    },
    {
      date: "2025-09-01",
      label: "Sep 2025",
      weeklyUsersMillions: 700,
      source: {
        label: "OpenAI",
        href: "https://openai.com/index/how-people-are-using-chatgpt/",
      },
    },
    {
      date: "2025-10-01",
      label: "Oct 2025",
      weeklyUsersMillions: 800,
      source: {
        label: "TechCrunch",
        href: "https://techcrunch.com/2025/10/06/sam-altman-says-chatgpt-has-hit-800m-weekly-active-users/",
      },
    },
    {
      date: "2026-09-01",
      label: "Sep 2026",
      weeklyUsersMillions: 1200,
      source: {
        label: "OpenAI",
        href: "https://openai.com/index/devday-2026-recap/",
      },
    },
  ],
  stats: [
    {
      text: "45% of U.S. consumers asked an AI tool for a local business recommendation in the past year, up from 6%.",
      source: {
        label: "BrightLocal, 2026",
        href: "https://www.brightlocal.com/research/lcrs-ai-trust/",
      },
    },
    {
      text: "Google still handles most searches, but it now answers with AI: AI Overviews reach 2.5B+ people a month.",
      source: {
        label: "Google I/O, May 2026",
        href: "https://blog.google/innovation-and-ai/sundar-pichai-io-2026/",
      },
    },
  ],
};
