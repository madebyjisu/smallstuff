import { Modal } from './Modal';
import { Button } from './Button';


interface DeleteConfirmModalProps {
    open: boolean;
    title?: string;
    message: string;
    deleting: boolean;
    error?: string;
    onClose: () => void;
    onConfirm: () => void;
}


export const DeleteConfirmModal = ({
    open,
    title = '상품 삭제',
    message,
    deleting,
    error,
    onClose,
    onConfirm,
}: DeleteConfirmModalProps) => {

    return (

        <Modal
            open={open}
            title={title}
            width={440}
            onClose={() => {
                if (!deleting) onClose();
            }}
        >

            <div className="delete-confirm">

                <p>{message}</p>

                {error && (
                    <p role="alert">
                        {error}
                    </p>
                )}

                <div className="modal-actions">

                    <Button
                        variant="outline"
                        width="100%"
                        disabled={deleting}
                        onClick={onClose}
                    >
                        취소
                    </Button>

                    <Button
                        width="100%"
                        disabled={deleting}
                        onClick={onConfirm}
                    >
                        {deleting ? '삭제 중...' : '삭제'}
                    </Button>

                </div>

            </div>

        </Modal>

    );

};
