import fs from "fs"
import { v2 as cloudinary } from 'cloudinary';
import { extractPublicId } from "cloudinary-build-url";
import { ApiError } from "./ApiError.js";

 cloudinary.config({ 
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME, 
        api_key: process.env.CLOUDINARY_API_KEY, 
        api_secret: process.env.CLOUDINARY_API_SECRET 
    });


const uploadOnCloudinary = async(localFilePath)=>{
    try {
        if(!localFilePath) return null;

        const response = await cloudinary.uploader.upload(localFilePath,{
            resource_type:"auto"
        })
        console.log("file uploaded on cloudinary : ", response.url);
        return response;

    } catch (error) {
        fs.unlinkSync(localFilePath)
        return null;
    }
}

const deleteFromCloudinary = async(imageUrl) =>{
   try {
     const publicId = extractPublicId(imageUrl)
     const response = await cloudinary.uploader.destroy(publicId)
     return response
   } catch (error) {
    throw new ApiError(400, "error while removing the file from cloudinary")
   }
}

export {uploadOnCloudinary, deleteFromCloudinary}