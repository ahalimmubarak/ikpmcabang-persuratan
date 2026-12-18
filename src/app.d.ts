declare global {
	namespace App {
		interface Locals {
			user: {
				id: number;
				username: string;
				mustChangePassword: boolean;
			} | null;
			clientIp: string;
		}
	}
}

export {};
