import { gql } from '@apollo/client';

export const GET_RECENT_ANALYSES = gql`
  query GetRecentAnalyses($limit: Int) {
    recentAnalyses(limit: $limit) {
      id
      status
      depth
      progress
      createdAt
      repository {
        id
        name
        owner
        fullName
        githubUrl
        languages
      }
    }
  }
`;

export const GET_ANALYSIS = gql`
  query GetAnalysis($id: ID!) {
    analysis(id: $id) {
      id
      status
      depth
      progress
      error
      repository {
        id
        fullName
        githubUrl
        fileTree
      }
      results {
        id
        techniqueId
        techniqueName
        renderType
        content
        confidence
      }
    }
  }
`;

export const GET_AVAILABLE_TECHNIQUES = gql`
  query GetAvailableTechniques {
    availableTechniques {
      id
      name
      description
      renderType
    }
  }
`;

export const GET_FILE_CONTENT = gql`
  query GetFileContent($repositoryId: ID!, $path: String!) {
    fileContent(repositoryId: $repositoryId, path: $path)
  }
`;
