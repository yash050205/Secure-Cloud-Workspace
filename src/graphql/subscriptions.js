/* eslint-disable */
// this is an auto generated file. This will be overwritten

export const onCreateFileRecord = /* GraphQL */ `
  subscription OnCreateFileRecord(
    $filter: ModelSubscriptionFileRecordFilterInput
    $owner: String
  ) {
    onCreateFileRecord(filter: $filter, owner: $owner) {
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
export const onUpdateFileRecord = /* GraphQL */ `
  subscription OnUpdateFileRecord(
    $filter: ModelSubscriptionFileRecordFilterInput
    $owner: String
  ) {
    onUpdateFileRecord(filter: $filter, owner: $owner) {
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
export const onDeleteFileRecord = /* GraphQL */ `
  subscription OnDeleteFileRecord(
    $filter: ModelSubscriptionFileRecordFilterInput
    $owner: String
  ) {
    onDeleteFileRecord(filter: $filter, owner: $owner) {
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
export const onCreateShare = /* GraphQL */ `
  subscription OnCreateShare(
    $filter: ModelSubscriptionShareFilterInput
    $owner: String
  ) {
    onCreateShare(filter: $filter, owner: $owner) {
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
export const onUpdateShare = /* GraphQL */ `
  subscription OnUpdateShare(
    $filter: ModelSubscriptionShareFilterInput
    $owner: String
  ) {
    onUpdateShare(filter: $filter, owner: $owner) {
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
export const onDeleteShare = /* GraphQL */ `
  subscription OnDeleteShare(
    $filter: ModelSubscriptionShareFilterInput
    $owner: String
  ) {
    onDeleteShare(filter: $filter, owner: $owner) {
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
