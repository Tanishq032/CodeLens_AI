import { gql } from '@apollo/client';

export const ANALYZE_REPOSITORY = gql`
  mutation AnalyzeRepository($input: AnalyzeRepositoryInput!) {
    analyzeRepository(input: $input) {
      id
      status
      depth
      progress
      repository {
        id
        fullName
        githubUrl
      }
    }
  }
`;
