// 반려견 정보 타입
export interface PetInfo {
    name: string;
    chest: string;
    backLength: string;
    neck: string;
    weight: string;
    legLength: string;
}

// 반려견 정보 초기값
export const initialPet: PetInfo = {
    name: '',
    chest: '',
    backLength: '',
    neck: '',
    weight: '',
    legLength: '',
};