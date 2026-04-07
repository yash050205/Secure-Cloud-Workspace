import React, { useRef, useState, useEffect } from 'react';
import {
  View, Flex, Heading, Button, Table, TableHead, TableRow, TableCell, TableBody, Badge, Loader, Card, TextField, SelectField, Text, Alert
} from '@aws-amplify/ui-react';
import { uploadData, getUrl, remove } from 'aws-amplify/storage';
import { generateClient } from 'aws-amplify/api';
import { fetchAuthSession } from 'aws-amplify/auth'; 
import { createFileRecord, deleteFileRecord } from './graphql/mutations';
import { listFileRecords } from './graphql/queries'; 
import emailjs from '@emailjs/browser';

const client = generateClient();

const customCreateShare = `
  mutation CreateShare($input: CreateShareInput!) {
    createShare(input: $input) { id fileId sharedWithEmail permissionType }
  }
`;

const customListShares = `
  query ListShares {
    listShares {
      items {
        id sharedWithEmail permissionType
        file { id fileName s3Key size createdAt owner uploaderEmail parentId fileType }
      }
    }
  }
`;

const Dashboard = ({ user, signOut }) => {
  const hiddenFileInput = useRef(null);
  const [isUploading, setIsUploading] = useState(false);
  const [files, setFiles] = useState([]); 
  const [allSystemFiles, setAllSystemFiles] = useState([]); 
  const [allShares, setAllShares] = useState([]); 
  const [isLoadingFiles, setIsLoadingFiles] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [fileToShare, setFileToShare] = useState(null);
  const [shareEmail, setShareEmail] = useState('');
  const [sharePermission, setSharePermission] = useState('VIEW_DOWNLOAD');
  const [isSharing, setIsSharing] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, file: null });
  const [isDeleting, setIsDeleting] = useState(false);

  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [currentParentId, setCurrentParentId] = useState(null); 
  const [folderHistory, setFolderHistory] = useState([{ id: null, name: 'Root' }]);

  const [activeTab, setActiveTab] = useState('PROFILE'); // Default to profile so users see their stats immediately!
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'success' });
  const userEmail = user?.signInDetails?.loginId;

  const showToast = (message, type = 'success') => {
    setToast({ isVisible: true, message, type });
    setTimeout(() => setToast({ isVisible: false, message: '', type: 'success' }), 4000);
  };

  useEffect(() => {
    checkAdminStatus();
    fetchFiles();
  }, []);

  const checkAdminStatus = async () => {
    try {
      const session = await fetchAuthSession();
      const groups = session.tokens?.accessToken?.payload['cognito:groups'] || [];
      if (groups.includes('Admin')) setIsAdmin(true);
    } catch (error) { console.error("Error checking admin", error); }
  };

  const fetchFiles = async () => {
    try {
      setIsLoadingFiles(true);
      const fileData = await client.graphql({ query: listFileRecords });
      const rawFiles = fileData.data.listFileRecords.items;
      setAllSystemFiles(rawFiles);

      const myUploadedFiles = rawFiles
        .filter(file => file.owner === user.username) 
        .map(f => ({ ...f, isMine: true }));

      const shareData = await client.graphql({ query: customListShares });
      const sharesList = shareData.data.listShares.items;
      setAllShares(sharesList); 
      
      const sharedWithMe = sharesList
        .filter(share => share.sharedWithEmail === userEmail && share.file !== null)
        .map(share => ({ ...share.file, isMine: false, permissionType: share.permissionType }));

      const uniqueSharedWithMe = Array.from(new Map(sharedWithMe.map(item => [item.id, item])).values());
      setFiles([...myUploadedFiles, ...uniqueSharedWithMe]);
    } catch (error) {
      showToast("Failed to load files.", "error");
    } finally {
      setIsLoadingFiles(false);
    }
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;
    try {
      setIsUploading(true);
      await client.graphql({
        query: createFileRecord,
        variables: { 
          input: { 
            fileName: newFolderName, 
            s3Key: `folder-${Date.now()}`, 
            size: 0, 
            fileType: 'FOLDER',
            uploaderEmail: userEmail,
            parentId: currentParentId 
          } 
        }
      });
      showToast(`Folder "${newFolderName}" created!`, "success");
      setNewFolderName('');
      setIsCreateFolderOpen(false);
      fetchFiles();
    } catch (error) {
      showToast("Failed to create folder.", "error");
    } finally {
      setIsUploading(false);
    }
  };

  const handleUploadClick = () => hiddenFileInput.current.click();

  const processFile = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    try {
      setIsUploading(true);
      const uniqueFileName = `${Date.now()}-${file.name}`;
      await uploadData({ key: uniqueFileName, data: file }).result;
      
      await client.graphql({
        query: createFileRecord,
        variables: { 
          input: { 
            fileName: file.name, 
            s3Key: uniqueFileName, 
            size: file.size, 
            fileType: file.type,
            uploaderEmail: userEmail,
            parentId: currentParentId 
          } 
        }
      });

      showToast("File uploaded successfully!", "success");
      fetchFiles(); 
      setActiveTab('MY_FILES'); 
    } catch (error) {
      showToast("Upload Error.", "error");
    } finally {
      setIsUploading(false);
      event.target.value = null; 
    }
  };

  const handleDownload = async (fileRecord) => {
    try {
      const result = await getUrl({ key: fileRecord.s3Key });
      window.open(result.url, '_blank');
    } catch (error) { showToast("Could not open file.", "error"); }
  };

  const confirmDeletePrompt = (file) => setDeleteModal({ isOpen: true, file });

  const executeDelete = async () => {
    if (!deleteModal.file) return;
    try {
      setIsDeleting(true);
      if (deleteModal.file.fileType !== 'FOLDER') {
        await remove({ key: deleteModal.file.s3Key });
      }
      await client.graphql({ query: deleteFileRecord, variables: { input: { id: deleteModal.file.id } } });
      
      showToast("Deleted securely.", "success");
      fetchFiles();
    } catch (error) {
      showToast("Failed to delete.", "error");
    } finally {
      setIsDeleting(false);
      setDeleteModal({ isOpen: false, file: null });
    }
  };

  const openShareModal = (file) => {
    setFileToShare(file); setShareEmail(''); setSharePermission('VIEW_DOWNLOAD'); setIsShareModalOpen(true);
  };

  const sendEmailNotification = async (recipientEmail, fileName, ownerEmail) => {
    try {
      await emailjs.send('service_7225uyh', 'template_gc390xn', {
        to_email: recipientEmail, from_email: ownerEmail, file_name: fileName,
        message: `${ownerEmail} shared a file with you.`
      }, 'aDBNdjlypiPcWEXPo');
    } catch (error) { console.error("EmailJS failed:", error); }
  };

  const submitShare = async () => {
    if (!shareEmail) return showToast("Enter an email.", "error");
    try {
      setIsSharing(true);
      await client.graphql({
        query: customCreateShare,
        variables: { input: { fileId: fileToShare.id, sharedWithEmail: shareEmail, permissionType: sharePermission } }
      });
      showToast(`Shared with ${shareEmail}!`, "success");
      setIsShareModalOpen(false); 
      fetchFiles(); 
      sendEmailNotification(shareEmail, fileToShare.fileName, userEmail);
    } catch (error) { showToast("Sharing Error.", "error"); } finally { setIsSharing(false); }
  };

  const formatBytes = (bytes) => {
    if (!bytes || bytes === 0) return '0 Bytes';
    const k = 1024, sizes = ['Bytes', 'KB', 'MB', 'GB'], i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const navigateIntoFolder = (folder) => {
    setCurrentParentId(folder.id);
    setFolderHistory([...folderHistory, { id: folder.id, name: folder.fileName }]);
  };

  const navigateToHistory = (index) => {
    const target = folderHistory[index];
    setCurrentParentId(target.id);
    setFolderHistory(folderHistory.slice(0, index + 1));
  };

  // --- DATA SEPARATION ---
  const myFiles = files.filter(f => f.isMine);
  const sharedWithMeFiles = files.filter(f => !f.isMine);
  const currentViewFiles = myFiles
    .filter(f => (f.parentId || null) === (currentParentId || null))
    .sort((a, b) => {
      if (a.fileType === 'FOLDER' && b.fileType !== 'FOLDER') return -1;
      if (a.fileType !== 'FOLDER' && b.fileType === 'FOLDER') return 1;
      return 0;
    });

  // --- NEW: PROFILE METRICS CALCULATIONS ---
  // 1. Calculate total storage used (ignoring folders)
  const totalStorageBytes = myFiles.reduce((acc, file) => acc + (file.size || 0), 0);
  const formattedStorage = formatBytes(totalStorageBytes);
  
  // 2. Identify unique collaborators ("Friends")
  const friendsSet = new Set();
  
  // Add people I have shared files with
  allShares.forEach(share => {
    const fileOwner = share.file?.owner || share.file?.uploaderEmail;
    // If I own the file, the person I shared it with is a friend
    if (fileOwner === user.username || fileOwner === userEmail) {
      friendsSet.add(share.sharedWithEmail);
    }
  });
  
  // Add people who have shared files with me
  sharedWithMeFiles.forEach(file => {
    if (file.uploaderEmail) friendsSet.add(file.uploaderEmail);
    else if (file.owner) friendsSet.add(file.owner);
  });
  
  // Make sure the user isn't listed as their own friend
  friendsSet.delete(userEmail);
  const friendsList = Array.from(friendsSet);

  return (
    <View backgroundColor="#f4f7f9" minHeight="100vh" position="relative" paddingBottom="4rem">
      
      {toast.isVisible && (
        <View position="fixed" top="20px" right="20px" zIndex="9999" style={{ transition: 'all 0.3s ease-in-out' }}>
          <Alert variation={toast.type} isDismissible={true} onDismiss={() => setToast({ ...toast, isVisible: false })} heading={toast.type === 'success' ? 'Success' : 'Error'} boxShadow="0 10px 15px rgba(0,0,0,0.1)" borderRadius="8px" padding="1rem">
            {toast.message}
          </Alert>
        </View>
      )}

      <Flex backgroundColor="#ffffff" padding="1rem 5%" justifyContent="space-between" alignItems="center" boxShadow="0 2px 4px rgba(0,0,0,0.04)" marginBottom="2.5rem">
        <Flex alignItems="center" gap="0.75rem">
          <Heading level={4} margin="0" color="#1a202c">☁️ Cloud Workspace</Heading>
          {isAdmin && <Badge variation="error" size="small">ADMIN</Badge>}
        </Flex>
        <Flex alignItems="center" gap="1.5rem">
          <Text color="#4a5568" fontWeight="500">{userEmail}</Text>
          <Button variation="link" onClick={signOut} color="#e53e3e" style={{ padding: '0.5rem 1rem' }}>Sign Out</Button>
        </Flex>
      </Flex>

      <View padding="0 5%" maxWidth="1600px" margin="0 auto">
        
        {/* NEW: Updated Tab Navigation with Profile Button */}
        <Flex justifyContent="space-between" alignItems="flex-end" marginBottom="1.5rem" wrap="wrap" gap="1rem">
          <Flex gap="0.5rem" backgroundColor="white" padding="0.35rem" borderRadius="10px" boxShadow="0 1px 3px rgba(0,0,0,0.05)">
            <Button variation={activeTab === 'PROFILE' ? 'primary' : 'link'} onClick={() => setActiveTab('PROFILE')} style={{ borderRadius: '8px', padding: '0.75rem 1.5rem', fontWeight: activeTab === 'PROFILE' ? '600' : '400' }}>👤 Profile</Button>
            <Button variation={activeTab === 'MY_FILES' ? 'primary' : 'link'} onClick={() => setActiveTab('MY_FILES')} style={{ borderRadius: '8px', padding: '0.75rem 1.5rem', fontWeight: activeTab === 'MY_FILES' ? '600' : '400' }}>📁 My Files</Button>
            <Button variation={activeTab === 'SHARED_WITH_ME' ? 'primary' : 'link'} onClick={() => setActiveTab('SHARED_WITH_ME')} style={{ borderRadius: '8px', padding: '0.75rem 1.5rem', fontWeight: activeTab === 'SHARED_WITH_ME' ? '600' : '400' }}>🤝 Shared With Me</Button>
            {isAdmin && (
              <Button variation={activeTab === 'ADMIN_PANEL' ? 'primary' : 'link'} onClick={() => setActiveTab('ADMIN_PANEL')} style={{ borderRadius: '8px', padding: '0.75rem 1.5rem', fontWeight: activeTab === 'ADMIN_PANEL' ? '600' : '400', color: activeTab !== 'ADMIN_PANEL' ? '#e53e3e' : 'white', backgroundColor: activeTab === 'ADMIN_PANEL' ? '#e53e3e' : 'transparent' }}>🛡️ System Monitor</Button>
            )}
          </Flex>

          <Flex gap="1rem">
            {activeTab === 'MY_FILES' && (
              <Button variation="menu" onClick={() => setIsCreateFolderOpen(true)} style={{ padding: '0.75rem 1.5rem', borderRadius: '8px', backgroundColor: 'white' }}>
                📁 New Folder
              </Button>
            )}
            <input type="file" ref={hiddenFileInput} onChange={processFile} style={{ display: 'none' }} />
            <Button variation="primary" onClick={handleUploadClick} isDisabled={isUploading} style={{ padding: '0.75rem 1.5rem', borderRadius: '8px', boxShadow: '0 4px 6px rgba(4, 125, 149, 0.2)' }}>
              {isUploading ? <Loader /> : '➕ Upload New File'}
            </Button>
          </Flex>
        </Flex>

        <View backgroundColor={activeTab === 'PROFILE' ? 'transparent' : 'white'} borderRadius="12px" boxShadow={activeTab === 'PROFILE' ? 'none' : "0 10px 15px -3px rgba(0,0,0,0.05), 0 4px 6px -2px rgba(0,0,0,0.025)"} padding={activeTab === 'PROFILE' ? '0' : '1rem'} border={activeTab === 'PROFILE' ? 'none' : "1px solid #edf2f7"}>
          
          {isLoadingFiles ? (
            <Flex justifyContent="center" padding="6rem" backgroundColor="white" borderRadius="12px"><Loader size="large" /></Flex>
          ) : (
            <>
              {/* NEW VIEW: USER PROFILE */}
              {activeTab === 'PROFILE' && (
                <Flex direction={{ base: 'column', md: 'row' }} gap="2rem" alignItems="flex-start">
                  
                  {/* Left Column: Account Details */}
                  <Card flex="1" padding="2.5rem" borderRadius="12px" boxShadow="0 10px 15px -3px rgba(0,0,0,0.05)" width="100%">
                    <Heading level={3} marginBottom="2rem" color="#1a202c">Account Overview</Heading>
                    
                    <Flex direction="column" gap="1.5rem">
                      <Flex justifyContent="space-between" alignItems="center" borderBottom="1px solid #edf2f7" paddingBottom="1rem">
                        <Text fontSize="1.1rem" fontWeight="600" color="#4a5568">Email Address</Text>
                        <Text fontSize="1.1rem" color="#3182ce" fontWeight="500">{userEmail}</Text>
                      </Flex>
                      <Flex justifyContent="space-between" alignItems="center" borderBottom="1px solid #edf2f7" paddingBottom="1rem">
                        <Text fontSize="1.1rem" fontWeight="600" color="#4a5568">Total Uploaded Files</Text>
                        <Badge variation="info" size="large">{myFiles.length}</Badge>
                      </Flex>
                      <Flex justifyContent="space-between" alignItems="center" borderBottom="1px solid #edf2f7" paddingBottom="1rem">
                        <Text fontSize="1.1rem" fontWeight="600" color="#4a5568">Total Received Files</Text>
                        <Badge variation="success" size="large">{sharedWithMeFiles.length}</Badge>
                      </Flex>
                      <Flex justifyContent="space-between" alignItems="center" borderBottom="1px solid #edf2f7" paddingBottom="1rem">
                        <Text fontSize="1.1rem" fontWeight="600" color="#4a5568">Storage Capacity Used</Text>
                        <Text fontSize="1.2rem" fontWeight="bold" color="#e53e3e">{formattedStorage}</Text>
                      </Flex>
                    </Flex>
                  </Card>

                  {/* Right Column: Friends / Network */}
                  <Card flex="1" padding="2.5rem" borderRadius="12px" boxShadow="0 10px 15px -3px rgba(0,0,0,0.05)" width="100%">
                    <Heading level={3} marginBottom="1rem" color="#1a202c">My Network</Heading>
                    <Text color="#718096" marginBottom="1.5rem">Users you have collaborated with or shared files to.</Text>
                    
                    <Flex direction="column" gap="1rem">
                      <Text fontSize="1.1rem" fontWeight="600" color="#4a5568">
                        Connections ({friendsList.length})
                      </Text>
                      
                      {friendsList.length > 0 ? (
                        <Flex wrap="wrap" gap="0.75rem">
                          {friendsList.map(friend => (
                            <Badge key={friend} variation="warning" size="large" style={{ padding: '0.5rem 1rem', borderRadius: '20px' }}>
                              🤝 {friend}
                            </Badge>
                          ))}
                        </Flex>
                      ) : (
                        <View padding="2rem" backgroundColor="#f8f9fa" borderRadius="8px" textAlign="center">
                          <Text color="#a0aec0">You haven't added any collaborators yet. Share a file to start building your network!</Text>
                        </View>
                      )}
                    </Flex>
                  </Card>
                </Flex>
              )}

              {/* VIEW 1: MY FILES */}
              {activeTab === 'MY_FILES' && (
                <>
                  <Flex gap="0.5rem" alignItems="center" marginBottom="1.5rem" padding="0.5rem 1rem" backgroundColor="#f8f9fa" borderRadius="8px">
                    {folderHistory.map((folder, index) => (
                      <React.Fragment key={folder.id || 'root'}>
                        <Button variation="link" size="small" onClick={() => navigateToHistory(index)} style={{ padding: '0', color: index === folderHistory.length - 1 ? '#2d3748' : '#3182ce', fontWeight: index === folderHistory.length - 1 ? 'bold' : 'normal' }}>
                          {folder.name}
                        </Button>
                        {index < folderHistory.length - 1 && <Text color="#a0aec0">/</Text>}
                      </React.Fragment>
                    ))}
                  </Flex>

                  <Table highlightOnHover variation="striped" style={{ width: '100%' }}>
                    <TableHead>
                      <TableRow>
                        <TableCell as="th" style={{ color: '#4a5568' }}>Name</TableCell>
                        <TableCell as="th" style={{ color: '#4a5568' }}>Size</TableCell>
                        <TableCell as="th" style={{ color: '#4a5568' }}>Date</TableCell>
                        <TableCell as="th" style={{ color: '#4a5568' }}>Sharing Status</TableCell>
                        <TableCell as="th" style={{ color: '#4a5568', textAlign: 'right', paddingRight: '2rem' }}>Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {currentViewFiles.map((file) => {
                        const fileShares = allShares.filter(share => share.file?.id === file.id);
                        const isShared = fileShares.length > 0;
                        const isFolder = file.fileType === 'FOLDER';

                        return (
                          <TableRow key={file.id} style={{ cursor: isFolder ? 'pointer' : 'default' }}>
                            <TableCell onClick={() => isFolder && navigateIntoFolder(file)}>
                              <Flex alignItems="center" gap="0.5rem">
                                <Text fontSize="1.2rem">{isFolder ? '📁' : '📄'}</Text>
                                <b style={{ color: '#2d3748' }}>{file.fileName}</b>
                              </Flex>
                            </TableCell>
                            <TableCell style={{ color: '#718096' }}>{isFolder ? '-' : formatBytes(file.size)}</TableCell>
                            <TableCell style={{ color: '#718096' }}>{new Date(file.createdAt).toLocaleDateString()}</TableCell>
                            <TableCell>
                              {isFolder ? <Text color="#a0aec0">-</Text> : (
                                <>
                                  <Badge variation={isShared ? "info" : "success"}>{isShared ? "Shared" : "Private"}</Badge>
                                  {isShared && <div style={{ fontSize: '0.75rem', marginTop: '6px', color: '#718096' }}>With: {fileShares.map(s => s.sharedWithEmail).join(', ')}</div>}
                                </>
                              )}
                            </TableCell>
                            <TableCell style={{ textAlign: 'right' }}>
                              <Flex gap="0.5rem" justifyContent="flex-end">
                                {isFolder ? (
                                  <Button size="small" variation="menu" onClick={() => navigateIntoFolder(file)}>Open</Button>
                                ) : (
                                  <>
                                    <Button size="small" variation="menu" onClick={() => handleDownload(file)}>Download</Button>
                                    <Button size="small" variation="menu" onClick={() => openShareModal(file)}>Share</Button>
                                  </>
                                )}
                                <Button size="small" variation="menu" colorTheme="error" onClick={(e) => { e.stopPropagation(); confirmDeletePrompt(file); }}>Delete</Button>
                              </Flex>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                      {currentViewFiles.length === 0 && (
                        <TableRow><TableCell colSpan="5" style={{ textAlign: 'center', padding: '4rem', color: '#a0aec0' }}><Text>This folder is empty.</Text></TableCell></TableRow>
                      )}
                    </TableBody>
                  </Table>
                </>
              )}

              {/* VIEW 2: SHARED WITH ME */}
              {activeTab === 'SHARED_WITH_ME' && (
                <Table highlightOnHover variation="striped" style={{ width: '100%' }}>
                  <TableHead>
                    <TableRow>
                      <TableCell as="th" style={{ color: '#4a5568' }}>File Name</TableCell>
                      <TableCell as="th" style={{ color: '#4a5568' }}>Original Owner</TableCell>
                      <TableCell as="th" style={{ color: '#4a5568' }}>Size</TableCell>
                      <TableCell as="th" style={{ color: '#4a5568' }}>My Access Level</TableCell>
                      <TableCell as="th" style={{ color: '#4a5568', textAlign: 'right', paddingRight: '2rem' }}>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {sharedWithMeFiles.map((file) => (
                      <TableRow key={file.id}>
                        <TableCell><b style={{ color: '#2d3748' }}>📄 {file.fileName}</b></TableCell>
                        <TableCell><Text color="#3182ce" fontWeight="600">{file.uploaderEmail || file.owner}</Text></TableCell>
                        <TableCell style={{ color: '#718096' }}>{formatBytes(file.size)}</TableCell>
                        <TableCell><Badge variation="warning">{file.permissionType === 'RESHARE' ? 'Reshare Granted' : 'View & Download'}</Badge></TableCell>
                        <TableCell style={{ textAlign: 'right' }}>
                          <Flex gap="0.5rem" justifyContent="flex-end">
                            <Button size="small" variation="menu" onClick={() => handleDownload(file)}>Download</Button>
                            {file.permissionType === 'RESHARE' && <Button size="small" variation="menu" onClick={() => openShareModal(file)}>Share</Button>}
                          </Flex>
                        </TableCell>
                      </TableRow>
                    ))}
                    {sharedWithMeFiles.length === 0 && (
                      <TableRow><TableCell colSpan="5" style={{ textAlign: 'center', padding: '4rem', color: '#a0aec0' }}><Text>No files have been shared with you yet.</Text></TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              )}

              {/* VIEW 3: ADMIN SYSTEM MONITOR */}
              {activeTab === 'ADMIN_PANEL' && (
                <Table highlightOnHover variation="striped" style={{ width: '100%' }}>
                  <TableHead>
                    <TableRow>
                      <TableCell as="th" style={{ color: '#4a5568' }}>System File Name</TableCell>
                      <TableCell as="th" style={{ color: '#4a5568' }}>Uploader (Owner)</TableCell>
                      <TableCell as="th" style={{ color: '#4a5568' }}>Type / Size</TableCell>
                      <TableCell as="th" style={{ color: '#4a5568', textAlign: 'right', paddingRight: '2rem' }}>Admin Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {allSystemFiles.map((file) => {
                      const isFolder = file.fileType === 'FOLDER';
                      return (
                        <TableRow key={file.id}>
                          <TableCell><b style={{ color: '#2d3748' }}>{isFolder ? '📁 ' : '📄 '}{file.fileName}</b></TableCell>
                          <TableCell><Text color="#e53e3e" fontWeight="600">{file.uploaderEmail || file.owner}</Text></TableCell>
                          <TableCell style={{ color: '#718096' }}>{isFolder ? 'Directory' : formatBytes(file.size)}</TableCell>
                          <TableCell style={{ textAlign: 'right' }}>
                            <Flex gap="0.5rem" justifyContent="flex-end">
                              {!isFolder && <Button size="small" variation="menu" onClick={() => handleDownload(file)}>Inspect</Button>}
                              <Button size="small" variation="menu" colorTheme="error" onClick={() => confirmDeletePrompt(file)}>Force Delete</Button>
                            </Flex>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </>
          )}
        </View>
      </View>

      {/* Create Folder Modal */}
      {isCreateFolderOpen && (
        <View position="absolute" top="0" left="0" right="0" bottom="0" backgroundColor="rgba(0,0,0,0.6)" display="flex" justifyContent="center" alignItems="center" zIndex="100" style={{ backdropFilter: 'blur(4px)' }}>
          <Card padding="2.5rem" width="450px" borderRadius="12px" boxShadow="0 20px 25px -5px rgba(0,0,0,0.1)">
            <Heading level={4} marginBottom="1.5rem" color="#1a202c">Create New Folder</Heading>
            <Flex direction="column" gap="1.25rem">
              <TextField label="Folder Name" placeholder="e.g. Project Assets" value={newFolderName} onChange={(e) => setNewFolderName(e.target.value)} />
              <Flex justifyContent="flex-end" gap="1rem" marginTop="1rem">
                <Button variation="link" onClick={() => setIsCreateFolderOpen(false)} color="#718096">Cancel</Button>
                <Button variation="primary" onClick={handleCreateFolder} isDisabled={isUploading} style={{ borderRadius: '8px' }}>
                  {isUploading ? <Loader /> : 'Create Folder'}
                </Button>
              </Flex>
            </Flex>
          </Card>
        </View>
      )}

      {/* Share Modal Overlay */}
      {isShareModalOpen && (
        <View position="absolute" top="0" left="0" right="0" bottom="0" backgroundColor="rgba(0,0,0,0.6)" display="flex" justifyContent="center" alignItems="center" zIndex="100" style={{ backdropFilter: 'blur(4px)' }}>
          <Card padding="2.5rem" width="450px" borderRadius="12px" boxShadow="0 20px 25px -5px rgba(0,0,0,0.1)">
            <Heading level={4} marginBottom="0.5rem" color="#1a202c">Share File</Heading>
            <Text marginBottom="1.5rem" color="#4a5568">Granting access to: <b style={{ color: '#2d3748' }}>{fileToShare?.fileName}</b></Text>
            <Flex direction="column" gap="1.25rem">
              <TextField label="User Email" placeholder="colleague@example.com" value={shareEmail} onChange={(e) => setShareEmail(e.target.value)} />
              <SelectField label="Permission Level" value={sharePermission} onChange={(e) => setSharePermission(e.target.value)}>
                <option value="VIEW_DOWNLOAD">View / Download</option>
                <option value="RESHARE">Reshare</option>
              </SelectField>
              <Flex justifyContent="flex-end" gap="1rem" marginTop="1rem">
                <Button variation="link" onClick={() => setIsShareModalOpen(false)} color="#718096">Cancel</Button>
                <Button variation="primary" onClick={submitShare} isDisabled={isSharing} style={{ borderRadius: '8px' }}>{isSharing ? <Loader /> : 'Send Invite'}</Button>
              </Flex>
            </Flex>
          </Card>
        </View>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal.isOpen && (
        <View position="absolute" top="0" left="0" right="0" bottom="0" backgroundColor="rgba(0,0,0,0.6)" display="flex" justifyContent="center" alignItems="center" zIndex="100" style={{ backdropFilter: 'blur(4px)' }}>
          <Card padding="2.5rem" width="450px" borderRadius="12px" boxShadow="0 20px 25px -5px rgba(0,0,0,0.1)">
            <Heading level={4} marginBottom="1rem" color="#e53e3e">Delete {deleteModal.file?.fileType === 'FOLDER' ? 'Folder' : 'File'}?</Heading>
            <Text marginBottom="2rem" color="#4a5568" lineHeight="1.5">
              Are you sure you want to permanently delete <b style={{ color: '#1a202c' }}>"{deleteModal.file?.fileName}"</b>? 
              {deleteModal.file?.fileType === 'FOLDER' && " (Note: Files inside will be orphaned)."}
            </Text>
            <Flex justifyContent="flex-end" gap="1rem">
              <Button variation="link" onClick={() => setDeleteModal({ isOpen: false, file: null })} color="#718096">Cancel</Button>
              <Button variation="primary" colorTheme="error" onClick={executeDelete} isDisabled={isDeleting} style={{ borderRadius: '8px' }}>
                {isDeleting ? <Loader /> : 'Yes, Delete Permanently'}
              </Button>
            </Flex>
          </Card>
        </View>
      )}

    </View>
  );
};

export default Dashboard;