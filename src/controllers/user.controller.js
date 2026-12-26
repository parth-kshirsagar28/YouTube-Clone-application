import {asyncHandler} from "../utils/asyncHandler.js"
import{ApiError} from "../utils/ApiError.js"
import {User} from "../models/user.model.js"
import { deleteFromCloudinary, uploadOnCloudinary } from "../utils/cloudinary.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import jwt from "jsonwebtoken"
import mongoose from "mongoose"

const generateAccessAndRefreshTokens = async (userId) => {
   const user = await User.findById(userId)
   const accessToken = user.generateAccessToken()
   const refreshToken = user.generateRefreshToken()
   user.refreshToken= refreshToken
   await user.save({validateBeforeSave : false})

   return { accessToken, refreshToken }

}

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

const loginUser = asyncHandler(async (req, res) => {
   //get user detail
   //check if username or email registered
   //check the password
   //token generation
   //cookie 

   const {username, email, password} = req.body

   if (!(username || email)) {
      throw new ApiError(400, "fill required details")
   }

   const user = await User.findOne({
      $or: [{username}, {email}]
   })

   if (!user) {
      throw new ApiError(404, "user does not exist");
   }

   const isPasswordValid = await user.isPasswordCorrect(password)

   if(!isPasswordValid){
      throw new ApiError(401, "invalid password")
   }

   const {accessToken, refreshToken} =await generateAccessAndRefreshTokens(user._id)

   const loggedInUser = await User.findById(user._id).select("-password -refreshToken")

   const options = {
      httpOnly: true, 
      secure: true
   }

      return res
               .status(200)
               .cookie("refreshToken", refreshToken, options)
               .cookie("accessToken", accessToken, options)
               .json(
                  new ApiResponse(
                     200, 
                     { user : loggedInUser, refreshToken, accessToken },
                     "user logged in successfully"
                  )
               )


})

const logoutUser = asyncHandler(async (req, res) => {
   const user = req.user
   await User.findByIdAndUpdate(
      user._id,
      {
         $set:{
            refreshToken: undefined
         }
      },
      {
         new: true
      }
   )

   const options = {
      httpOnly: true, 
      secure: true
   }

   return res
            .status(200)
            .clearCookie("accessToken", options)
            .clearCookie("refreshToken", options)
            .json(new ApiResponse(200, {}, "user logged out successfully"))


})

const refreshAccessToken = asyncHandler(async (req, res) => {
   const incomingRefreshToken = req.cookies.refreshToken || req.body.refreshToken

   if(!incomingRefreshToken){
      throw new ApiError(401, "unauthorized request")
   }

   try {
      const decodedToken = jwt.verify(incomingRefreshToken, process.env.REFRESH_TOKEN_SECRET)
   
      const user = await User.findById(decodedToken._id)
   
      if(!user){
         throw new ApiError(401, "invalid refresh token")
      }
   
      if(incomingRefreshToken !== user.refreshToken){
         throw new ApiError(401, "refresh token is expired or used");
      }
   
      const {accessToken, newRefreshToken} = generateAccessAndRefreshTokens(user._id)
   
      const options = {
         httpOnly: true,
         secure: true
      }
      
      return res     
               .status(200)
               .cookie("accessToken", accessToken, options)
               .cookie("refreshToken", newRefreshToken, options)
               .json(
                  new ApiResponse(
                     200, {accessToken, refreshToken: newRefreshToken}, "access token refreshed"
                  )
               )
   } catch (error) {
      throw new ApiError(401, error?.message || "invalid refresh token")
   }

})

const changeCurrentPassword = asyncHandler(async (req, res) => {
   const { oldPassword, newPassword } = req.body

   const user = await User.findById(req.user?._id)

   const isPasswordCorrect = user.isPasswordCorrect(oldPassword)

   if(!isPasswordCorrect){
      throw new ApiError(400, "inalid old password")
   }

   user.password = newPassword
   await user.save({validateBeforeSave: true})

   return res
            .status(200)
            .json(
               new ApiResponse(200 ,{}, "password changed successfully")
            )
  
})

const getCurrentUser = asyncHandler(async (req, res) => {
   return res
            .status(200)
            .json(
               new ApiResponse(200, req.user , "current user fetched successfully")
            )
})

const updateAccountDetails = asyncHandler(async (req, res) => {
   
   const {fullName, email} = req.body

   if(!(fullName || email)){
      throw new ApiError(401, "fullName or email is required")
   }

   const user = await User.findByIdAndUpdate(
      req.user?._id,
      {
         $set: {
            fullName: fullName,
            email: email
         }
      },
      {new: true}
   ).select("-password -refreshToken")

   return res
            .status(200)
            .json(
               new ApiResponse(200, user, "account details updated successfully")
            )

})

const updateUserAvatar = asyncHandler(async (req, res) => {
   const avatarLocalPath = req.file?.path

   if(!avatarLocalPath){
      throw new ApiError(400, "avatar file is missing")
   }

   const oldUserData = await User.findById(req.user?._id)
   if(!oldUserData){
      throw new ApiError(404, "user not found")
   }

   const oldAvatarUrl = oldUserData.avatar

   const avatar = await uploadOnCloudinary(avatarLocalPath)

   if(!avatar.url){
      throw new ApiError(500, "error while uploading to cloudinary")
   }

   const user = await User.findByIdAndUpdate(
      req.user?._id,
      {
         $set:{
            avatar: avatar.url
         }
      },
      {new: true}
   ).select("-password -refreshToken")

   if (oldAvatarUrl) {
      await deleteFromCloudinary(oldAvatarUrl)
   }

   return res
            .status(200)
            .json(
               new ApiResponse(200, user, "avatar upadated successfully")
            )

})

const updateUserCoverImage = asyncHandler(async (req, res) => {
   const coverImageLocalPath = req.file?.path

   if(!coverImageLocalPath){
      throw new ApiError(400, "coverImage file is missing")
   }

   const oldUserData = await User.findById(req.user?._id)
   if(!oldUserData){
      throw new ApiError(404, "user not found")
   }

   const oldCoverImageUrl = oldUserData.coverImage

   const coverImage = await uploadOnCloudinary(coverImageLocalPath)

   if(!coverImage.url){
      throw new ApiError(500, "error while uploading to cloudinary")
   }

   const user = await User.findByIdAndUpdate(
      req.user?._id,
      {
         $set:{
            coverImage: coverImage.url
         }
      },
      {new: true}
   ).select("-password -refreshToken")
   
   if (oldCoverImageUrl) {
      await deleteFromCloudinary(oldCoverImageUrl)
   }

   return res
            .status(200)
            .json(
               new ApiResponse(200, user, "coverImage upadated successfully")
            )

})

const getUserChannelProfile = asyncHandler(async(req, res) => {
   
   const {username} = req.params

   if (!username?.trim()) {
    throw new ApiError(400, "username is missing")
}

   const channel = await User.aggregate([
      {
         $match:{
            username: username?.trim().toLowerCase()
         }
      },
      {
         $lookup:{
            from: "subscriptions",
            localField:"_id",
            foreignField:"channel",
            as:"subscribers"
         }
      },
      {
         $lookup:{
            from: "subscriptions",
            localField:"_id",
            foreignField:"subscriber",
            as:"subscribedTo"
         }
      },
      {
         $addFields:{
            subscribersCount: {
               $size: "$subscribers"
            },
            channelsSubscribedToCount:{
               $size: "$subscribedTo"
            },
            isSubscribed:{
               $cond: {
                  if: {$in: [req.user?._id, "$subscribers.subscriber"]},
                  then: true,
                  else: false
               }
            }
         }
      },

      {
         $project:{
            username: 1,
            fullName: 1,
            email: 1,
            avatar: 1,
            coverImage: 1,
            subscribersCount: 1,
            channelsSubscribedToCount: 1,
            isSubscribed: 1

         }
      }

   ])

   if(channel.length === 0){
      throw new ApiError(404, "channel does not exists")
   }

   return res
            .status(200)
            .json(
               new ApiResponse(200, channel[0], "User channel fetched successfully")
            )

})

const getWatchHistory = asyncHandler(async(req, res) => {

   const user = await User.aggregate([
      {
         $match: {
            _id: new mongoose.Types.ObjectId(req.user?._id)
         }
      },
      {
         $lookup:{
            from: "videos",
            localField: "watchHistory",
            foreignField: "_id",
            as: "watchHistory",
            pipeline:[
               {
                  $lookup:{
                     from: "users",
                     localField: "owner",
                     foreignField: "_id",
                     as: "owner",
                     pipeline:[
                        {
                           $project:{
                              username: 1,
                              fullName: 1,
                              avatar: 1
                           }
                        }
                     ]
                  }
               },
               {
                  $addFields:{
                     owner: {
                        $first: "$owner"
                     }
                  }
               }
            ]
         }
      }
   ])
   
   return res
            .status(200)
            .json(
               new ApiResponse(200, user[0].watchHistory, "watchHistory fetched successfully")
            )
})

export {
    registerUser,
    loginUser,
    logoutUser,
    refreshAccessToken,
    changeCurrentPassword,
    getCurrentUser,
    updateAccountDetails,
    updateUserAvatar,
    updateUserCoverImage,
    getUserChannelProfile,
    getWatchHistory
}