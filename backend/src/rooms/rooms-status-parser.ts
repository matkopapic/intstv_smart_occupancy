import { InternalServerErrorException } from '@nestjs/common';

export type EricssonContentNode = {
  source?: {
    resource?: string;
  };
  value: number;
  time: string;
};

export type EricssonStatusResponse = {
  contentNodes?: EricssonContentNode[];
};

export function getLatestContentNode(
  contentNodes: EricssonContentNode[],
  resourceDescription: string,
): EricssonContentNode {
  if (contentNodes.length === 0) {
    throw new InternalServerErrorException(
      `No status readings found for resource ${resourceDescription}`,
    );
  }

  return [...contentNodes].sort((left, right) => {
    return new Date(right.time).getTime() - new Date(left.time).getTime();
  })[0];
}

export function parseLatestBooleanValue(
  payload: EricssonStatusResponse,
  resourceDescription: string,
): boolean {
  const latestNode = getLatestContentNode(payload.contentNodes ?? [], resourceDescription);
  return latestNode.value === 1;
}

export function parseLatestNumericValue(
  payload: EricssonStatusResponse,
  resourceDescription: string,
): number {
  const latestNode = getLatestContentNode(payload.contentNodes ?? [], resourceDescription);
  return latestNode.value;
}
