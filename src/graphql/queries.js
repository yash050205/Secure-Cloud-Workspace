/* eslint-disable */
// this is an auto generated file. This will be overwritten

export const getFileRecord = /* GraphQL */ `
  query GetFileRecord($id: ID!) {
    getFileRecord(id: $id) {
      id
      fileName
      s3Key
      size
      fileType
      owner
      uploaderEmail
      parentId
      shares {
        nextToken
        __typename
      }
      createdAt
      updatedAt
      __typename
    }
  }
`;
export const listFileRecords = /* GraphQL */ `
  query ListFileRecords(
    $filter: ModelFileRecordFilterInput
    $limit: Int
    $nextToken: String
  ) {
    listFileRecords(filter: $filter, limit: $limit, nextToken: $nextToken) {
      items {
        id
        fileName
        s3Key
        size
        fileType
        owner
        uploaderEmail
        parentId
        createdAt
        updatedAt
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const getShare = /* GraphQL */ `
  query GetShare($id: ID!) {
    getShare(id: $id) {
      id
      fileId
      sharedWithEmail
      permissionType
      file {
        id
        fileName
        s3Key
        size
        fileType
        owner
        uploaderEmail
        parentId
        createdAt
        updatedAt
        __typename
      }
      createdAt
      updatedAt
      owner
      __typename
    }
  }
`;
export const listShares = /* GraphQL */ `
  query ListShares(
    $filter: ModelShareFilterInput
    $limit: Int
    $nextToken: String
  ) {
    listShares(filter: $filter, limit: $limit, nextToken: $nextToken) {
      items {
        id
        fileId
        sharedWithEmail
        permissionType
        createdAt
        updatedAt
        owner
        __typename
      }
      nextToken
      __typename
    }
  }
`;
export const sharesByFileId = /* GraphQL */ `
  query SharesByFileId(
    $fileId: ID!
    $sortDirection: ModelSortDirection
    $filter: ModelShareFilterInput
    $limit: Int
    $nextToken: String
  ) {
    sharesByFileId(
      fileId: $fileId
      sortDirection: $sortDirection
      filter: $filter
      limit: $limit
      nextToken: $nextToken
    ) {
      items {
        id
        fileId
        sharedWithEmail
        permissionType
        createdAt
        updatedAt
        owner
        __typename
      }
      nextToken
      __typename
    }
  }
`;
