/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { AttachmentMetadata, ComposerAttachment } from '../types/index.js';
import {
  MAX_ATTACHMENTS_PER_MESSAGE,
  deleteAttachmentApi,
  getFileExtension,
  isImageAttachment,
  uploadAttachmentWithProgress,
  validateClientAttachment,
} from '../services/attachmentService.js';

export function useAttachments(conversationId: number | null) {
  const [attachments, setAttachments] = useState<ComposerAttachment[]>([]);
  const [attachmentNotice, setAttachmentNotice] = useState<string | null>(null);
  const attachmentsRef = useRef<ComposerAttachment[]>([]);

  useEffect(() => {
    attachmentsRef.current = attachments;
  }, [attachments]);

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      for (const item of attachmentsRef.current) {
        if (item.previewUrl && typeof URL.revokeObjectURL === 'function') {
          URL.revokeObjectURL(item.previewUrl);
        }
      }
    };
  }, []);

  const clearAttachmentNotice = useCallback(() => {
    setAttachmentNotice(null);
  }, []);

  const uploadSingleItem = useCallback(
    async (localId: string, file: File, targetConvId: number | null) => {
      try {
        const serverAtt = await uploadAttachmentWithProgress(file, targetConvId, (percent) => {
          setAttachments((prev) =>
            prev.map((item) =>
              item.localId === localId && item.uploadState === 'uploading'
                ? { ...item, progress: percent }
                : item
            )
          );
        });

        setAttachments((prev) =>
          prev.map((item) =>
            item.localId === localId
              ? {
                  ...item,
                  uploadState: serverAtt.processingStatus,
                  progress: 100,
                  error: serverAtt.extractionError || null,
                  serverAttachment: serverAtt,
                }
              : item
          )
        );
      } catch (error: any) {
        setAttachments((prev) =>
          prev.map((item) =>
            item.localId === localId
              ? {
                  ...item,
                  uploadState: 'failed',
                  progress: 0,
                  error: error?.message || 'Upload failed. Please try again.',
                }
              : item
          )
        );
      }
    },
    []
  );

  const addFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const incoming = Array.from(fileList || []);
      if (incoming.length === 0) return;

      const currentCount = attachmentsRef.current.length;
      const availableSlots = MAX_ATTACHMENTS_PER_MESSAGE - currentCount;

      if (availableSlots <= 0) {
        setAttachmentNotice(`Maximum ${MAX_ATTACHMENTS_PER_MESSAGE} files can be attached per message.`);
        return;
      }

      const filesToProcess = incoming.slice(0, availableSlots);
      if (incoming.length > availableSlots) {
        setAttachmentNotice(
          `Only ${availableSlots} more file${availableSlots === 1 ? '' : 's'} can be added (limit ${MAX_ATTACHMENTS_PER_MESSAGE} per message).`
        );
      } else {
        setAttachmentNotice(null);
      }

      const rejectedErrors: string[] = [];
      const newItems: ComposerAttachment[] = [];

      for (const file of filesToProcess) {
        const validation = validateClientAttachment(file);
        if (!validation.valid) {
          if (validation.error) rejectedErrors.push(validation.error);
          continue;
        }

        const isImage = isImageAttachment(file.name, file.type);
        let previewUrl: string | undefined;
        if (isImage && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
          try {
            previewUrl = URL.createObjectURL(file);
          } catch {
            previewUrl = undefined;
          }
        }

        const localId = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
        newItems.push({
          localId,
          file,
          originalFilename: file.name,
          mimeType: file.type || 'application/octet-stream',
          fileExtension: validation.extension || getFileExtension(file.name),
          fileSize: file.size,
          kind: isImage ? 'image' : 'document',
          uploadState: 'uploading',
          progress: 5,
          error: null,
          previewUrl,
        });
      }

      if (rejectedErrors.length > 0) {
        setAttachmentNotice(rejectedErrors[0]);
      }

      if (newItems.length === 0) return;

      setAttachments((prev) => [...prev, ...newItems]);

      await Promise.all(
        newItems.map((item) =>
          item.file ? uploadSingleItem(item.localId, item.file, conversationId) : Promise.resolve()
        )
      );
    },
    [conversationId, uploadSingleItem]
  );

  const retryAttachment = useCallback(
    async (localId: string) => {
      const target = attachmentsRef.current.find((a) => a.localId === localId);
      if (!target || !target.file) return;

      setAttachments((prev) =>
        prev.map((item) =>
          item.localId === localId
            ? { ...item, uploadState: 'uploading', progress: 5, error: null }
            : item
        )
      );

      await uploadSingleItem(localId, target.file, conversationId);
    },
    [conversationId, uploadSingleItem]
  );

  const removeAttachment = useCallback((localId: string) => {
    const target = attachmentsRef.current.find((a) => a.localId === localId);
    if (target?.previewUrl && typeof URL.revokeObjectURL === 'function') {
      URL.revokeObjectURL(target.previewUrl);
    }
    if (target?.serverAttachment?.id) {
      deleteAttachmentApi(target.serverAttachment.id);
    }
    setAttachments((prev) => prev.filter((a) => a.localId !== localId));
    setAttachmentNotice(null);
  }, []);

  const clearPendingAttachments = useCallback((deleteUnlinkedOnServer = false) => {
    const current = attachmentsRef.current;
    for (const item of current) {
      if (item.previewUrl && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(item.previewUrl);
      }
      if (deleteUnlinkedOnServer && item.serverAttachment?.id) {
        deleteAttachmentApi(item.serverAttachment.id);
      }
    }
    setAttachments([]);
    setAttachmentNotice(null);
  }, []);

  const consumeSendableAttachments = useCallback((): AttachmentMetadata[] => {
    const ready = attachmentsRef.current
      .filter(
        (a) =>
          a.serverAttachment &&
          (a.uploadState === 'ready' || a.uploadState === 'extracted' || a.uploadState === 'unsupported')
      )
      .map((a) => a.serverAttachment as AttachmentMetadata);

    if (ready.length > 0) {
      for (const item of attachmentsRef.current) {
        if (item.previewUrl && typeof URL.revokeObjectURL === 'function') {
          URL.revokeObjectURL(item.previewUrl);
        }
      }
      setAttachments([]);
      setAttachmentNotice(null);
    }
    return ready;
  }, []);

  const isUploadingAny = attachments.some((a) => a.uploadState === 'uploading');
  const hasSendableAttachments = attachments.some(
    (a) =>
      a.serverAttachment &&
      (a.uploadState === 'ready' || a.uploadState === 'extracted' || a.uploadState === 'unsupported')
  );
  const hasImageAttachment = attachments.some((a) => a.kind === 'image');

  return {
    attachments,
    attachmentNotice,
    clearAttachmentNotice,
    addFiles,
    retryAttachment,
    removeAttachment,
    clearPendingAttachments,
    consumeSendableAttachments,
    isUploadingAny,
    hasSendableAttachments,
    hasImageAttachment,
  };
}
