/* eslint-disable */
// this is an auto generated file. This will be overwritten

export const createFileRecord = /* GraphQL */ `
  mutation CreateFileRecord(
    $input: CreateFileRecordInput!
    $condition: ModelFileRecordConditionInput
  ) {
    createFileRecord(input: $input, condition: $condition) {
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
export const updateFileRecord = /* GraphQL */ `
  mutation UpdateFileRecord(
    $input: UpdateFileRecordInput!
    $condition: ModelFileRecordConditionInput
  ) {
    updateFileRecord(input: $input, condition: $condition) {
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
export const deleteFileRecord = /* GraphQL */ `
  mutation DeleteFileRecord(
    $input: DeleteFileRecordInput!
    $condition: ModelFileRecordConditionInput
  ) {
    deleteFileRecord(input: $input, condition: $condition) {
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
export const createShare = /* GraphQL */ `
  mutation CreateShare(
    $input: CreateShareInput!
    $condition: ModelShareConditionInput
  ) {
    createShare(input: $input, condition: $condition) {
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
export const updateShare = /* GraphQL */ `
  mutation UpdateShare(
    $input: UpdateShareInput!
    $condition: ModelShareConditionInput
  ) {
    updateShare(input: $input, condition: $condition) {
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
export const deleteShare = /* GraphQL */ `
  mutation DeleteShare(
    $input: DeleteShareInput!
    $condition: ModelShareConditionInput
  ) {
    deleteShare(input: $input, condition: $condition) {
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
