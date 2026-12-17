import type { ProfileConfig } from "../types/profileConfig";
import rawProfileSettings from "../content/profile-settings/profile.json";

const profileSettings = rawProfileSettings as ProfileConfig;

export const profileConfig: ProfileConfig = {
	avatar: profileSettings.avatar || "assets/images/avatar.avif",
	name: profileSettings.name,
	bio: profileSettings.bio,
	links: (profileSettings.links ?? []).map((link) => ({
		name: link.name,
		icon: link.icon,
		url: link.url,
		showName: false,
	})),
};
