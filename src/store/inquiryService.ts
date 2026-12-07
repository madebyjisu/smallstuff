import {
    addDoc,
    collection,
    onSnapshot,
    serverTimestamp,
} from 'firebase/firestore';

import { auth, db } from '../firebase/config';

import { isInquiryCategory } from '../types/inquiry';

import type {
    InquiryInput,
    InquiryRecord,
} from '../types/inquiry';


// 1:1 문의 등록
export const createInquiry = async (
    uid: string,
    input: InquiryInput
) => {

    // 로그인 회원 확인
    if (
        !uid ||
        auth.currentUser?.uid !== uid
    ) {
        throw new Error('로그인이 필요합니다.');
    }

    const title = input.title.trim();
    const content = input.content.trim();

    // 문의 유형 검증
    if (!isInquiryCategory(input.category)) {
        throw new Error('문의 유형을 선택해 주세요.');
    }

    // 제목 검증
    if (!title || title.length > 100) {
        throw new Error(
            '문의 제목을 100자 이내로 입력해 주세요.'
        );
    }

    // 문의 내용 검증
    if (!content || content.length > 2000) {
        throw new Error(
            '문의 내용을 2000자 이내로 입력해 주세요.'
        );
    }

    // 회원별 문의 데이터 저장
    const result = await addDoc(

        collection(
            db,
            'users',
            uid,
            'inquiries'
        ),

        {
            category: input.category,
            title,
            content,
            status: 'pending',
            reply: null,
            createdAt: serverTimestamp(),
        }

    );

    return result.id;

};


// 회원별 문의 내역 실시간 조회
export const subscribeMyInquiries = (
    uid: string,
    onChange: (data: InquiryRecord[]) => void,
    onError: () => void
) => {

    return onSnapshot(

        collection(
            db,
            'users',
            uid,
            'inquiries'
        ),

        (snapshot) => {

            // 다른 회원의 데이터 출력 방지
            if (auth.currentUser?.uid !== uid) return;

            const inquiries = snapshot.docs.map(
                (item) => ({

                    ...item.data(),
                    id: item.id,

                }) as InquiryRecord
            );

            // 최신 문의부터 표시
            inquiries.sort((a, b) =>

                (b.createdAt?.toMillis() ?? 0) -
                (a.createdAt?.toMillis() ?? 0)

            );

            onChange(inquiries);

        },

        (error) => {

            console.error(error);

            if (auth.currentUser?.uid === uid) {
                onError();
            }

        }

    );

};