import gql from 'graphql-tag';

export const typeDefs = gql`
  # ─── Scalars ────────────────────────────────────────────────
  scalar DateTime
  scalar JSON

  # ─── Enums ─────────────────────────────────────────────────
  enum AnalysisScope {
    FILE
    SNIPPET
    REPO
    MODULE
    PR
  }

  enum AnalysisStatus {
    PENDING
    PROCESSING
    COMPLETED
    FAILED
  }

  enum AnalysisDepth {
    OVERVIEW
    STANDARD
    DEEP
  }

  enum RenderType {
    DIAGRAM
    TEXT
    INTERACTIVE
    MIXED
  }

  # ─── Types ─────────────────────────────────────────────────
  type User {
    id: ID!
    email: String!
    name: String
    avatarUrl: String
    githubId: String
    role: String!
    createdAt: DateTime!
    repositories: [Repository!]!
    recentAnalyses: [Analysis!]!
  }

  type Repository {
    id: ID!
    githubUrl: String!
    name: String!
    owner: String!
    fullName: String!
    defaultBranch: String!
    description: String
    languages: JSON
    sizeKb: Int!
    starCount: Int!
    forkCount: Int!
    isPrivate: Boolean!
    topics: [String!]!
    fileTree: JSON
    lastAnalyzedAt: DateTime
    createdAt: DateTime!
    analyses: [Analysis!]!
  }

  type Analysis {
    id: ID!
    repository: Repository
    scope: AnalysisScope!
    targetPath: String
    snippetContent: String
    snippetLanguage: String
    status: AnalysisStatus!
    depth: AnalysisDepth!
    progress: Int!
    error: String
    results: [ExplanationResult!]!
    createdAt: DateTime!
    completedAt: DateTime
  }

  type ExplanationResult {
    id: ID!
    techniqueId: String!
    techniqueName: String!
    content: JSON!
    renderType: RenderType!
    confidence: Float
    processingTimeMs: Int
    tokenCount: Int
    createdAt: DateTime!
  }

  type FileNode {
    name: String!
    path: String!
    type: String!
    size: Int
    language: String
    children: [FileNode!]
  }

  type AuthPayload {
    accessToken: String!
    refreshToken: String!
    user: User!
  }

  type AnalysisProgress {
    analysisId: ID!
    status: AnalysisStatus!
    progress: Int!
    currentTechnique: String
    completedTechniques: [String!]!
    results: [ExplanationResult!]
    error: String
  }

  type ExplanationTechnique {
    id: String!
    name: String!
    description: String!
    supportedInputTypes: [AnalysisScope!]!
    renderType: RenderType!
    priority: String!
  }

  # ─── Inputs ────────────────────────────────────────────────
  input AnalyzeRepositoryInput {
    githubUrl: String!
    depth: AnalysisDepth
    techniques: [String!]
  }

  input AnalyzeFileInput {
    repositoryId: String!
    filePath: String!
    depth: AnalysisDepth
    techniques: [String!]
  }

  input AnalyzeSnippetInput {
    code: String!
    language: String
    techniques: [String!]
  }

  # ─── Queries ───────────────────────────────────────────────
  type Query {
    # User
    me: User

    # Repositories
    repository(id: ID!): Repository
    repositoryByUrl(githubUrl: String!): Repository
    myRepositories(limit: Int, offset: Int): [Repository!]!

    # Analysis
    analysis(id: ID!): Analysis
    recentAnalyses(limit: Int): [Analysis!]!

    # Explanation Techniques
    availableTechniques: [ExplanationTechnique!]!

    # File Content
    fileContent(repositoryId: ID!, path: String!): String!
  }

  # ─── Mutations ─────────────────────────────────────────────
  type Mutation {
    # Analysis
    analyzeRepository(input: AnalyzeRepositoryInput!): Analysis!
    analyzeFile(input: AnalyzeFileInput!): Analysis!
    analyzeSnippet(input: AnalyzeSnippetInput!): Analysis!

    # Repository
    deleteRepository(id: ID!): Boolean!
    refreshRepository(id: ID!): Repository!

    # Auth (for non-OAuth flows)
    refreshToken(refreshToken: String!): AuthPayload!
  }

  # ─── Subscriptions ─────────────────────────────────────────
  type Subscription {
    analysisProgress(analysisId: ID!): AnalysisProgress!
  }
`;
