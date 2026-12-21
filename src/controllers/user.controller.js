import {asyncHandler} from "../utils/asyncHandler.js"
import{ApiError} from "../utils/ApiError.js"
import {User} from "../models/user.model.js"
import { uploadOnCloudinary } from "../utils/cloudinary.js"
import {ApiResponse} from "../utils/ApiResponse.js"

const registerUser = asyncHandler(async (req, res) => {
     //get user details
     //check if everything is filled 
     //check if username already exist 
     //check if avatar and cover uploaded 
     //upload to cloudinary

     const {username, email, password, fullName} = req.body
     console.log("email: ",email)
     console.log("password: ",password)

     if(!username){
        throw new ApiError(400, "username is required")
     }
     if(!email){
        throw new ApiError(400, "email is required")
     }
     if(!password){
        throw new ApiError(400, "password is required")
     }
     if(!fullName){
        throw new ApiError(400, "fullName is required")
     }

     const userExistance = await User.findOne({
        $or: [{username} , {email}]
     })

     if (userExistance) {
        throw new ApiError(409, "user with email or username already exist")
     }

     const avatarLocalPath = req.files?.avatar[0]?.path;
     const coverImageLocalPath = req.files?.coverImage[0]?.path;

     if(!avatarLocalPath){
        throw new ApiError(400, "avatar file is required")
     }
     if(!coverImageLocalPath){
        throw new ApiError(400, "cover image file is required")
     }

     const avatar = await uploadOnCloudinary(avatarLocalPath);
     const coverImage = await uploadOnCloudinary(coverImageLocalPath);

     if (!avatar) {
        throw new ApiError(400, "avatar file is required")
     }
     if (!coverImage) {
        throw new ApiError(400, "cover image file is required")
     }

     const user = await User.create({
        username: username.toLowerCase(),
        email,
        password,
        fullName,
        avatar: avatar.url,
        coverImage: coverImage.url
     })

     const userCreated = await User.findById(user._id).select(
        "-password -refreshToken"
     )

     if (!userCreated) {
        throw new ApiError(500, "Problem occured while registering user")
     }

     return res.status(201).json(
        new ApiResponse(
            200,
            userCreated,
            "user registered successfully"
        )
     )


})

export {
    registerUser
}