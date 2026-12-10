export function orderMatchesSource(source: string | undefined, filter: string): boolean {
  return filter === "all" || (source || "in-app") === filter;
}

export function customerMatchesAgentAndTags(
  customer: { agentName: string; tags: string[] },
  agentFilter: string,
  tagFilter: string,
): boolean {
  const agentMatches = agentFilter === "all" || customer.agentName === agentFilter;
  const tagMatches = tagFilter === "all" || customer.tags.some((tag) => tag.toLowerCase() === tagFilter.toLowerCase());
  return agentMatches && tagMatches;
}
