export type RelevanceValue = 2 | 1 | -1 | null;

export interface Prerequisite {
  concept: string;
  description: string;
}

export interface ExplainResult {
  simple: string;
  intermediate: string;
  technical: string;
  prerequisites: Prerequisite[];
}

export interface FeedItem {
  id: string;
  type: "paper" | "blog" | "release";
  title: string;
  venue: string;
  date: string;
  authors: string;
  abstract: string;
  tags: string[];
  score: number;
  citations: number | null;
  url: string;
  arxiv_id: string | null;
  relevance?: RelevanceValue;
}

export interface UserProfile {
  ratings: Record<string, RelevanceValue>; // item id -> rating
  tagWeights: Record<string, number>;       // tag -> cumulative weight
}
